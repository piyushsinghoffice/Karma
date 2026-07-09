from django.db import models


class NotificationType(models.TextChoices):
    ISSUE_STATUS = "issue_status", "Issue Status"
    COMMENT = "comment", "Comment"
    VERIFICATION = "verification", "Verification"
    MODERATION = "moderation", "Moderation"
