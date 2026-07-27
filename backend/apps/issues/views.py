from django.db.models import Count
from django.db import transaction
from rest_framework import mixins, status, viewsets
from rest_framework.decorators import action
from rest_framework.permissions import IsAuthenticated
from rest_framework.parsers import FormParser, MultiPartParser
from rest_framework.response import Response
from rest_framework.throttling import ScopedRateThrottle

from apps.issues.constants import IssueEventType
from apps.issues.models import Issue, IssueEvent, IssueResolution, IssueResolutionImage
from apps.issues.permissions import IsActiveAuthenticated, IsAuthenticatedForWrite
from apps.issues.tasks import enqueue_image_privacy_scrub
from apps.analytics.tasks import enqueue_analytics_refresh
from apps.notifications.constants import NotificationType
from apps.notifications.services import notification_recipients_for_issue
from apps.notifications.tasks import enqueue_issue_fanout
from apps.issues.serializers import (
    IssueCreateSerializer,
    IssueDetailSerializer,
    IssueListSerializer,
    IssueReopenSerializer,
    IssueResolutionCreateSerializer,
    IssueStatusUpdateSerializer,
)
from services.ai_client.rules import verify_resolution


class IssueViewSet(mixins.CreateModelMixin, mixins.ListModelMixin, mixins.RetrieveModelMixin, viewsets.GenericViewSet):
    queryset = (
        Issue.objects.select_related("reporter")
        .select_related("state", "district", "constituency", "ward")
        .prefetch_related(
            "images",
            "events__actor",
            "comments__author",
            "verifications__verifier",
            "resolutions__resolver",
            "resolutions__images",
        )
        .annotate(
            upvote_count=Count("votes", distinct=True),
            verification_count=Count("verifications", distinct=True),
            comment_count=Count("comments", distinct=True),
        )
        .order_by("-created_at")
    )
    permission_classes = [IsAuthenticatedForWrite]
    parser_classes = [MultiPartParser, FormParser]
    throttle_classes = [ScopedRateThrottle]
    filterset_fields = ("category", "status", "severity", "reporter")
    search_fields = ("title", "description", "address")
    ordering_fields = ("created_at", "community_confidence")

    def get_serializer_class(self):
        if self.action == "create":
            return IssueCreateSerializer
        if self.action == "retrieve":
            return IssueDetailSerializer
        if self.action == "status":
            return IssueStatusUpdateSerializer
        if self.action == "resolve":
            return IssueResolutionCreateSerializer
        if self.action == "reopen":
            return IssueReopenSerializer
        return IssueListSerializer

    def get_throttles(self):
        if self.action == "create":
            self.throttle_scope = "issue_write"
        elif self.action == "resolve":
            self.throttle_scope = "resolution_write"
        elif self.action == "reopen":
            self.throttle_scope = "reopen_write"
        else:
            return []
        return super().get_throttles()

    def get_queryset(self):
        queryset = super().get_queryset()
        bbox = self.request.query_params.get("bbox")
        reporter_id = self.request.query_params.get("reporter")
        verified_by = self.request.query_params.get("verified_by")
        if bbox:
            west, south, east, north = [float(value) for value in bbox.split(",")]
            queryset = queryset.filter(
                longitude__gte=west,
                longitude__lte=east,
                latitude__gte=south,
                latitude__lte=north,
            )
        if reporter_id:
            queryset = queryset.filter(reporter_id=reporter_id)
        if verified_by:
            queryset = queryset.filter(verifications__verifier_id=verified_by).distinct()
        return queryset

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        issue = serializer.save()
        output = IssueDetailSerializer(issue, context=self.get_serializer_context())
        headers = self.get_success_headers(output.data)
        return Response(output.data, status=status.HTTP_201_CREATED, headers=headers)

    @action(detail=True, methods=["post"], permission_classes=[IsActiveAuthenticated])
    def status(self, request, pk=None):
        issue = self.get_object()
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        with transaction.atomic():
            previous = issue.status
            issue.status = serializer.validated_data["status"]
            issue.save(update_fields=["status", "updated_at"])
            IssueEvent.objects.create(
                issue=issue,
                actor=request.user,
                event_type=IssueEventType.ISSUE_STATUS_CHANGED,
                from_status=previous,
                to_status=issue.status,
                payload={"reason": serializer.validated_data.get("reason", "")},
            )
            enqueue_issue_fanout(
                recipients=notification_recipients_for_issue(issue),
                actor=request.user,
                type=NotificationType.ISSUE_STATUS,
                title="Issue status updated",
                body=f"{issue.title} is now {issue.status.replace('_', ' ')}.",
                issue_id=issue.id,
            )
            enqueue_analytics_refresh()
        return Response(IssueDetailSerializer(issue, context=self.get_serializer_context()).data, status=status.HTTP_200_OK)

    @action(detail=True, methods=["post"], permission_classes=[IsActiveAuthenticated])
    def resolve(self, request, pk=None):
        issue = self.get_object()
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        with transaction.atomic():
            ai_result = verify_resolution(
                before_image_count=issue.images.count(),
                after_image_count=len(serializer.validated_data["images"]),
                note=serializer.validated_data.get("note", ""),
            )
            resolution = IssueResolution.objects.create(
                issue=issue,
                resolver=request.user,
                note=serializer.validated_data.get("note", ""),
                verification_confidence=ai_result["confidence"],
            )
            for image in serializer.validated_data["images"]:
                resolution_image = IssueResolutionImage.objects.create(
                    resolution=resolution, image=image
                )
                transaction.on_commit(
                    lambda resolution_image=resolution_image: enqueue_image_privacy_scrub(
                        resolution_image
                    )
                )
            previous = issue.status
            issue.status = "resolved"
            issue.save(update_fields=["status", "updated_at"])
            IssueEvent.objects.create(
                issue=issue,
                actor=request.user,
                event_type=IssueEventType.ISSUE_RESOLVED,
                from_status=previous,
                to_status=issue.status,
                payload={
                    "resolution_id": resolution.id,
                    "verification_confidence": ai_result["confidence"],
                    "source": ai_result["source"],
                },
            )
            enqueue_issue_fanout(
                recipients=notification_recipients_for_issue(issue),
                actor=request.user,
                type=NotificationType.ISSUE_STATUS,
                title="Issue resolved",
                body=f"{issue.title} was marked resolved.",
                issue_id=issue.id,
            )
            enqueue_analytics_refresh()
        return Response(IssueDetailSerializer(issue, context=self.get_serializer_context()).data, status=status.HTTP_200_OK)

    @action(detail=True, methods=["post"], permission_classes=[IsActiveAuthenticated])
    def reopen(self, request, pk=None):
        issue = self.get_object()
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        with transaction.atomic():
            previous = issue.status
            issue.status = "reopened"
            issue.save(update_fields=["status", "updated_at"])
            IssueEvent.objects.create(
                issue=issue,
                actor=request.user,
                event_type=IssueEventType.ISSUE_REOPENED,
                from_status=previous,
                to_status=issue.status,
                payload={"reason": serializer.validated_data["reason"]},
            )
            enqueue_issue_fanout(
                recipients=notification_recipients_for_issue(issue),
                actor=request.user,
                type=NotificationType.ISSUE_STATUS,
                title="Issue reopened",
                body=f"{issue.title} was reopened by the community.",
                issue_id=issue.id,
            )
            enqueue_analytics_refresh()
        return Response(IssueDetailSerializer(issue, context=self.get_serializer_context()).data, status=status.HTTP_200_OK)
