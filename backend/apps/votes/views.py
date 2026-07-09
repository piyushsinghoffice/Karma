from django.db import IntegrityError, transaction
from rest_framework import mixins, status, viewsets
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.throttling import ScopedRateThrottle

from apps.analytics.tasks import enqueue_analytics_refresh
from apps.issues.constants import IssueEventType
from apps.issues.models import IssueEvent
from apps.issues.permissions import IsAuthenticatedForWrite
from apps.reputation.constants import ReputationEventType
from apps.votes.models import IssueVote
from apps.votes.serializers import IssueVoteCreateSerializer, IssueVoteSerializer
from services.reputation_engine import record_reputation_event


class IssueVoteViewSet(mixins.CreateModelMixin, mixins.ListModelMixin, viewsets.GenericViewSet):
    queryset = IssueVote.objects.select_related("user", "issue")
    permission_classes = [IsAuthenticatedForWrite]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "vote_write"
    filterset_fields = ("issue",)
    ordering_fields = ("created_at",)

    def get_permissions(self):
        if self.action == "list":
            return [AllowAny()]
        return super().get_permissions()

    def get_throttles(self):
        if self.action != "create":
            return []
        return super().get_throttles()

    def get_serializer_class(self):
        if self.action == "create":
            return IssueVoteCreateSerializer
        return IssueVoteSerializer

    def get_queryset(self):
        queryset = super().get_queryset()
        issue_id = self.request.query_params.get("issue")
        if issue_id:
            queryset = queryset.filter(issue_id=issue_id)
        return queryset

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        try:
            with transaction.atomic():
                vote = serializer.save(user=request.user)
                IssueEvent.objects.create(
                    issue=vote.issue,
                    actor=request.user,
                    event_type=IssueEventType.ISSUE_UPVOTED,
                    to_status=vote.issue.status,
                    payload={"vote_id": vote.id},
                )
                record_reputation_event(
                    user=request.user,
                    actor=request.user,
                    event_type=ReputationEventType.ISSUE_UPVOTED,
                    delta=1,
                    metadata={"issue_id": vote.issue_id, "vote_id": vote.id},
                )
                enqueue_analytics_refresh()
        except IntegrityError:
            existing = IssueVote.objects.get(issue_id=serializer.validated_data["issue"].id, user=request.user)
            output = IssueVoteSerializer(existing, context=self.get_serializer_context())
            return Response(output.data, status=status.HTTP_200_OK)

        output = IssueVoteSerializer(vote, context=self.get_serializer_context())
        headers = self.get_success_headers(output.data)
        return Response(output.data, status=status.HTTP_201_CREATED, headers=headers)
