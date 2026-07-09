from django.db import IntegrityError, transaction
from rest_framework import mixins, status, viewsets
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.throttling import ScopedRateThrottle

from apps.analytics.tasks import enqueue_analytics_refresh
from apps.issues.constants import IssueEventType, IssueStatus
from apps.issues.models import IssueEvent
from apps.issues.permissions import IsAuthenticatedForWrite
from apps.notifications.constants import NotificationType
from apps.notifications.services import notification_recipients_for_issue
from apps.notifications.tasks import enqueue_issue_fanout
from apps.reputation.constants import ReputationEventType
from apps.verification.constants import VerificationDecision
from apps.verification.models import IssueVerification
from apps.verification.serializers import IssueVerificationCreateSerializer, IssueVerificationSerializer
from services.reputation_engine import record_reputation_event


class IssueVerificationViewSet(mixins.CreateModelMixin, mixins.ListModelMixin, viewsets.GenericViewSet):
    queryset = IssueVerification.objects.select_related("verifier", "issue")
    permission_classes = [IsAuthenticatedForWrite]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "verification_write"
    filterset_fields = ("issue", "decision")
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
            return IssueVerificationCreateSerializer
        return IssueVerificationSerializer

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
                verification = serializer.save(verifier=request.user)
                _apply_verification_side_effects(verification=verification, actor=request.user)
        except IntegrityError:
            existing = IssueVerification.objects.get(issue_id=serializer.validated_data["issue"].id, verifier=request.user)
            output = IssueVerificationSerializer(existing, context=self.get_serializer_context())
            return Response(output.data, status=status.HTTP_200_OK)

        output = IssueVerificationSerializer(verification, context=self.get_serializer_context())
        headers = self.get_success_headers(output.data)
        return Response(output.data, status=status.HTTP_201_CREATED, headers=headers)


def _apply_verification_side_effects(*, verification: IssueVerification, actor) -> None:
    event_type = (
        IssueEventType.ISSUE_VERIFIED
        if verification.decision == VerificationDecision.CONFIRM
        else IssueEventType.ISSUE_VERIFICATION_REJECTED
    )
    IssueEvent.objects.create(
        issue=verification.issue,
        actor=actor,
        event_type=event_type,
        to_status=verification.issue.status,
        payload={"verification_id": verification.id, "decision": verification.decision, "note": verification.note},
    )
    enqueue_issue_fanout(
        recipients=notification_recipients_for_issue(verification.issue),
        actor=actor,
        type=NotificationType.VERIFICATION,
        title="Issue verification update",
        body=f"{actor.full_name} submitted a {verification.decision} verification for {verification.issue.title}.",
        issue_id=verification.issue_id,
    )
    enqueue_analytics_refresh()

    if verification.decision != VerificationDecision.CONFIRM:
        return

    record_reputation_event(
        user=verification.verifier,
        actor=actor,
        event_type=ReputationEventType.ISSUE_VERIFIED,
        delta=5,
        metadata={"issue_id": verification.issue_id, "verification_id": verification.id},
    )

    confirm_count = verification.issue.verifications.filter(decision=VerificationDecision.CONFIRM).count()
    if confirm_count >= 2 and verification.issue.status == IssueStatus.OPEN:
        previous = verification.issue.status
        verification.issue.status = IssueStatus.VERIFIED
        verification.issue.save(update_fields=["status", "updated_at"])
        IssueEvent.objects.create(
            issue=verification.issue,
            actor=actor,
            event_type=IssueEventType.ISSUE_STATUS_CHANGED,
            from_status=previous,
            to_status=verification.issue.status,
            payload={"source": "community_verification", "confirmations": confirm_count},
        )
