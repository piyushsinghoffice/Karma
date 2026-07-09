from django.db import models


class ReputationEventType(models.TextChoices):
    ISSUE_REPORTED = "issue_reported", "Issue Reported"
    ISSUE_VERIFIED = "issue_verified", "Issue Verified"
    COMMENT_CONTRIBUTED = "comment_contributed", "Comment Contributed"
    ISSUE_UPVOTED = "issue_upvoted", "Issue Upvoted"
    ISSUE_REJECTED = "issue_rejected", "Issue Rejected"
    USER_SUSPENDED = "user_suspended", "User Suspended"
    MANUAL_ADJUSTMENT = "manual_adjustment", "Manual Adjustment"
