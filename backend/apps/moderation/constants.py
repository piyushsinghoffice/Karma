from django.db import models


class ModerationActionType(models.TextChoices):
    REJECT_ISSUE = "reject_issue", "Reject Issue"
    MARK_DUPLICATE = "mark_duplicate", "Mark Duplicate"
    SUSPEND_USER = "suspend_user", "Suspend User"
    RESTORE_USER = "restore_user", "Restore User"
