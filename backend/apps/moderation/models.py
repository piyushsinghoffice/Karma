from django.conf import settings
from django.db import models

from apps.issues.models import Issue
from apps.moderation.constants import ModerationActionType


class ModerationAction(models.Model):
    moderator = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.PROTECT,
        related_name="moderation_actions_taken",
    )
    target_user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.PROTECT,
        related_name="moderation_actions_received",
        null=True,
        blank=True,
    )
    issue = models.ForeignKey(Issue, on_delete=models.PROTECT, related_name="moderation_actions", null=True, blank=True)
    action_type = models.CharField(max_length=32, choices=ModerationActionType.choices)
    reason = models.CharField(max_length=280)
    metadata = models.JSONField(default=dict, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ("-created_at",)
