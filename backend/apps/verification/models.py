from django.conf import settings
from django.db import models

from apps.issues.models import Issue
from apps.verification.constants import VerificationDecision


class IssueVerification(models.Model):
    issue = models.ForeignKey(Issue, on_delete=models.CASCADE, related_name="verifications")
    verifier = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.PROTECT,
        related_name="issue_verifications",
    )
    decision = models.CharField(max_length=16, choices=VerificationDecision.choices)
    note = models.CharField(max_length=280, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ("created_at",)
        constraints = [models.UniqueConstraint(fields=["issue", "verifier"], name="unique_issue_verification_per_user")]
        indexes = [models.Index(fields=["issue", "created_at"])]
