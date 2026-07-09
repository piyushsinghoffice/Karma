from django.db import transaction
from rest_framework import status
from rest_framework.generics import CreateAPIView
from rest_framework.response import Response
from rest_framework.throttling import ScopedRateThrottle

from apps.accounts.models import User
from apps.analytics.tasks import enqueue_analytics_refresh
from apps.issues.constants import IssueEventType, IssueStatus
from apps.issues.models import Issue, IssueEvent
from apps.moderation.constants import ModerationActionType
from apps.moderation.models import ModerationAction
from apps.moderation.permissions import IsModeratorOrAdmin
from apps.moderation.serializers import (
    IssueModerationSerializer,
    ModerationActionSerializer,
    UserModerationSerializer,
)
from apps.notifications.constants import NotificationType
from apps.notifications.services import create_notification
from apps.reputation.constants import ReputationEventType
from services.reputation_engine import record_reputation_event


class IssueModerationView(CreateAPIView):
    permission_classes = [IsModeratorOrAdmin]
    serializer_class = IssueModerationSerializer
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "moderation_write"

    def get_serializer_context(self):
        context = super().get_serializer_context()
        issue = Issue.objects.select_related("reporter").get(pk=self.kwargs["issue_id"])
        context["issue"] = issue
        return context

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        issue = self.get_serializer_context()["issue"]

        with transaction.atomic():
            action = apply_issue_moderation(issue=issue, moderator=request.user, **serializer.validated_data)
        output = ModerationActionSerializer(action)
        return Response(output.data, status=status.HTTP_201_CREATED)


class UserModerationView(CreateAPIView):
    permission_classes = [IsModeratorOrAdmin]
    serializer_class = UserModerationSerializer
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "moderation_write"

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = User.objects.get(pk=self.kwargs["user_id"])

        with transaction.atomic():
            action = apply_user_moderation(user=user, moderator=request.user, **serializer.validated_data)
        output = ModerationActionSerializer(action)
        return Response(output.data, status=status.HTTP_201_CREATED)


def apply_issue_moderation(*, issue: Issue, moderator: User, action: str, reason: str, duplicate_of: int | None = None):
    metadata: dict[str, int | str] = {}

    if action == ModerationActionType.REJECT_ISSUE:
        previous = issue.status
        issue.status = IssueStatus.REJECTED
        issue.save(update_fields=["status", "updated_at"])
        IssueEvent.objects.create(
            issue=issue,
            actor=moderator,
            event_type=IssueEventType.MODERATION_ACTION_TAKEN,
            from_status=previous,
            to_status=issue.status,
            payload={"action": action, "reason": reason},
        )
        record_reputation_event(
            user=issue.reporter,
            actor=moderator,
            event_type=ReputationEventType.ISSUE_REJECTED,
            delta=-20,
            metadata={"issue_id": issue.id, "reason": reason},
        )
        create_notification(
            user=issue.reporter,
            type=NotificationType.MODERATION,
            title="Issue moderated",
            body=f"Your issue '{issue.title}' was rejected: {reason}",
            link=f"/issues/{issue.id}",
            metadata={"issue_id": issue.id, "action": action},
        )
    elif action == ModerationActionType.MARK_DUPLICATE:
        if not duplicate_of:
            raise ValueError("duplicate_of is required when marking a duplicate.")
        issue.duplicate_of_id = duplicate_of
        issue.save(update_fields=["duplicate_of", "updated_at"])
        IssueEvent.objects.create(
            issue=issue,
            actor=moderator,
            event_type=IssueEventType.ISSUE_MARKED_DUPLICATE,
            to_status=issue.status,
            payload={"action": action, "reason": reason, "duplicate_of": duplicate_of},
        )
        metadata["duplicate_of"] = duplicate_of
    enqueue_analytics_refresh()

    return ModerationAction.objects.create(
        moderator=moderator,
        target_user=issue.reporter,
        issue=issue,
        action_type=action,
        reason=reason,
        metadata=metadata,
    )


def apply_user_moderation(*, user: User, moderator: User, action: str, reason: str):
    user.is_suspended = action == ModerationActionType.SUSPEND_USER
    user.save(update_fields=["is_suspended", "updated_at"])
    if action == ModerationActionType.SUSPEND_USER:
        record_reputation_event(
            user=user,
            actor=moderator,
            event_type=ReputationEventType.USER_SUSPENDED,
            delta=-30,
            metadata={"reason": reason},
        )
    create_notification(
        user=user,
        type=NotificationType.MODERATION,
        title="Account moderation update",
        body=f"Your account status changed due to moderator action: {reason}",
        link="/profile",
        metadata={"action": action},
    )
    enqueue_analytics_refresh()
    return ModerationAction.objects.create(
        moderator=moderator,
        target_user=user,
        action_type=action,
        reason=reason,
        metadata={},
    )
