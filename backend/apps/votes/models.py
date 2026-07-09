from django.conf import settings
from django.db import models

from apps.issues.models import Issue


class IssueVote(models.Model):
    issue = models.ForeignKey(Issue, on_delete=models.CASCADE, related_name="votes")
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.PROTECT, related_name="issue_votes")
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ("created_at",)
        constraints = [models.UniqueConstraint(fields=["issue", "user"], name="unique_issue_upvote_per_user")]
        indexes = [models.Index(fields=["issue", "created_at"])]
