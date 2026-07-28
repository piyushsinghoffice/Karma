from django.db import models


class IssueCategory(models.TextChoices):
    POTHOLE = "pothole", "Pothole"
    ROAD_DAMAGE = "road_damage", "Road Damage"
    GARBAGE = "garbage", "Garbage"
    BROKEN_STREETLIGHT = "broken_streetlight", "Broken Streetlight"
    WATER_LEAKAGE = "water_leakage", "Water Leakage"
    DRAINAGE = "drainage", "Drainage"
    BROKEN_FOOTPATH = "broken_footpath", "Broken Footpath"
    ILLEGAL_DUMPING = "illegal_dumping", "Illegal Dumping"
    OPEN_MANHOLE = "open_manhole", "Open Manhole"
    TRAFFIC_SIGNAL = "traffic_signal", "Traffic Signal"
    PUBLIC_TOILET = "public_toilet", "Public Toilet"
    PARK_DAMAGE = "park_damage", "Park Damage"
    ENCROACHMENT = "encroachment", "Encroachment"
    STRAY_ANIMALS = "stray_animals", "Stray Animals"
    OTHER = "other", "Other"


class IssueStatus(models.TextChoices):
    OPEN = "open", "Open"
    VERIFIED = "verified", "Verified"
    ACKNOWLEDGED = "acknowledged", "Acknowledged"
    IN_PROGRESS = "in_progress", "In Progress"
    RESOLVED = "resolved", "Resolved"
    REOPENED = "reopened", "Reopened"
    CLOSED = "closed", "Closed"
    REJECTED = "rejected", "Rejected"


class IssueSeverity(models.TextChoices):
    LOW = "low", "Low"
    MEDIUM = "medium", "Medium"
    HIGH = "high", "High"
    CRITICAL = "critical", "Critical"


class IssueEventType(models.TextChoices):
    ISSUE_CREATED = "issue_created", "Issue Created"
    ISSUE_STATUS_CHANGED = "issue_status_changed", "Issue Status Changed"
    ISSUE_IMAGE_ADDED = "issue_image_added", "Issue Image Added"
    COMMENT_ADDED = "comment_added", "Comment Added"
    ISSUE_UPVOTED = "issue_upvoted", "Issue Upvoted"
    ISSUE_VERIFIED = "issue_verified", "Issue Verified"
    ISSUE_VERIFICATION_REJECTED = "issue_verification_rejected", "Issue Verification Rejected"
    ISSUE_MARKED_DUPLICATE = "issue_marked_duplicate", "Issue Marked Duplicate"
    MODERATION_ACTION_TAKEN = "moderation_action_taken", "Moderation Action Taken"
    ISSUE_RESOLVED = "issue_resolved", "Issue Resolved"
    ISSUE_REOPENED = "issue_reopened", "Issue Reopened"
