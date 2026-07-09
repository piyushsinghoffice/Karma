from django.contrib.gis.db import models
from django.conf import settings

from apps.constituencies.models import Constituency, District, State, Ward
from apps.issues.constants import IssueCategory, IssueEventType, IssueSeverity, IssueStatus


class Issue(models.Model):
    reporter = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.PROTECT, related_name="reported_issues")
    title = models.CharField(max_length=160)
    description = models.TextField()
    category = models.CharField(max_length=32, choices=IssueCategory.choices)
    severity = models.CharField(max_length=16, choices=IssueSeverity.choices, default=IssueSeverity.MEDIUM)
    status = models.CharField(max_length=32, choices=IssueStatus.choices, default=IssueStatus.OPEN)
    location = models.PointField(geography=True, srid=4326)
    latitude = models.DecimalField(max_digits=9, decimal_places=6)
    longitude = models.DecimalField(max_digits=9, decimal_places=6)
    address = models.CharField(max_length=255, blank=True)
    community_confidence = models.DecimalField(max_digits=5, decimal_places=2, default=0)
    state = models.ForeignKey(State, on_delete=models.PROTECT, related_name="issues", null=True, blank=True)
    district = models.ForeignKey(District, on_delete=models.PROTECT, related_name="issues", null=True, blank=True)
    constituency = models.ForeignKey(
        Constituency, on_delete=models.PROTECT, related_name="issues", null=True, blank=True
    )
    ward = models.ForeignKey(Ward, on_delete=models.PROTECT, related_name="issues", null=True, blank=True)
    duplicate_of = models.ForeignKey("self", blank=True, null=True, on_delete=models.PROTECT, related_name="duplicates")
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ("-created_at",)
        indexes = [
            models.Index(fields=["category", "status"]),
            models.Index(fields=["created_at"]),
        ]


class IssueImage(models.Model):
    issue = models.ForeignKey(Issue, on_delete=models.CASCADE, related_name="images")
    image = models.ImageField(upload_to="issues/before/")
    created_at = models.DateTimeField(auto_now_add=True)


class IssueEvent(models.Model):
    issue = models.ForeignKey(Issue, on_delete=models.CASCADE, related_name="events")
    actor = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.PROTECT, related_name="issue_events")
    event_type = models.CharField(max_length=64, choices=IssueEventType.choices)
    from_status = models.CharField(max_length=32, choices=IssueStatus.choices, blank=True)
    to_status = models.CharField(max_length=32, choices=IssueStatus.choices, blank=True)
    payload = models.JSONField(default=dict, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ("created_at",)


class IssueResolution(models.Model):
    issue = models.ForeignKey(Issue, on_delete=models.CASCADE, related_name="resolutions")
    resolver = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.PROTECT, related_name="issue_resolutions")
    note = models.CharField(max_length=280, blank=True)
    verification_confidence = models.DecimalField(max_digits=5, decimal_places=2, default=0)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ("-created_at",)


class IssueResolutionImage(models.Model):
    resolution = models.ForeignKey(IssueResolution, on_delete=models.CASCADE, related_name="images")
    image = models.ImageField(upload_to="issues/after/")
    created_at = models.DateTimeField(auto_now_add=True)
