from django.db import transaction
from rest_framework import mixins, status, viewsets
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.throttling import ScopedRateThrottle

from apps.comments.models import Comment
from apps.comments.serializers import CommentCreateSerializer, CommentSerializer
from apps.analytics.tasks import enqueue_analytics_refresh
from apps.issues.constants import IssueEventType
from apps.issues.models import IssueEvent
from apps.issues.permissions import IsAuthenticatedForWrite
from apps.notifications.constants import NotificationType
from apps.notifications.services import notification_recipients_for_issue
from apps.notifications.tasks import enqueue_issue_fanout
from apps.reputation.constants import ReputationEventType
from services.reputation_engine import record_reputation_event


class CommentViewSet(mixins.CreateModelMixin, mixins.ListModelMixin, viewsets.GenericViewSet):
    queryset = Comment.objects.select_related("author", "issue")
    permission_classes = [IsAuthenticatedForWrite]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "comment_write"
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
            return CommentCreateSerializer
        return CommentSerializer

    def get_queryset(self):
        queryset = super().get_queryset()
        issue_id = self.request.query_params.get("issue")
        if issue_id:
            queryset = queryset.filter(issue_id=issue_id)
        return queryset

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        with transaction.atomic():
            comment = serializer.save(author=request.user)
            IssueEvent.objects.create(
                issue=comment.issue,
                actor=request.user,
                event_type=IssueEventType.COMMENT_ADDED,
                to_status=comment.issue.status,
                payload={"comment_id": comment.id, "body": comment.body},
            )
            record_reputation_event(
                user=request.user,
                actor=request.user,
                event_type=ReputationEventType.COMMENT_CONTRIBUTED,
                delta=2,
                metadata={"issue_id": comment.issue_id, "comment_id": comment.id},
            )
            enqueue_issue_fanout(
                recipients=notification_recipients_for_issue(comment.issue),
                actor=request.user,
                type=NotificationType.COMMENT,
                title="New comment on your issue",
                body=f"{request.user.full_name} commented on {comment.issue.title}.",
                issue_id=comment.issue_id,
            )
            enqueue_analytics_refresh()
        output = CommentSerializer(comment, context=self.get_serializer_context())
        headers = self.get_success_headers(output.data)
        return Response(output.data, status=status.HTTP_201_CREATED, headers=headers)
