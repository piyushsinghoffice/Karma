from django.db import models

from apps.constituencies.models import Constituency
from apps.representatives.models import Representative


class AnalyticsSnapshot(models.Model):
    snapshot_key = models.CharField(max_length=32, unique=True)
    total_issues = models.IntegerField(default=0)
    open_issues = models.IntegerField(default=0)
    resolved_issues = models.IntegerField(default=0)
    resolution_rate = models.DecimalField(max_digits=5, decimal_places=2, default=0)
    average_resolution_hours = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    top_categories = models.JSONField(default=list, blank=True)
    refreshed_at = models.DateTimeField(auto_now=True)


class ConstituencyAnalytics(models.Model):
    constituency = models.OneToOneField(
        Constituency, on_delete=models.CASCADE, related_name="analytics"
    )
    total_issues = models.IntegerField(default=0)
    open_issues = models.IntegerField(default=0)
    resolved_issues = models.IntegerField(default=0)
    resolution_rate = models.DecimalField(max_digits=5, decimal_places=2, default=0)
    average_resolution_hours = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    top_category = models.CharField(max_length=32, blank=True)
    refreshed_at = models.DateTimeField(auto_now=True)


class RepresentativeAnalytics(models.Model):
    representative = models.OneToOneField(
        Representative, on_delete=models.CASCADE, related_name="analytics"
    )
    total_issues = models.IntegerField(default=0)
    open_issues = models.IntegerField(default=0)
    resolved_issues = models.IntegerField(default=0)
    resolution_rate = models.DecimalField(max_digits=5, decimal_places=2, default=0)
    average_resolution_hours = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    refreshed_at = models.DateTimeField(auto_now=True)
