from django.conf import settings
from django.db import models

from apps.reputation.constants import ReputationEventType


class TrustLevel(models.Model):
    key = models.SlugField(max_length=32, unique=True)
    label = models.CharField(max_length=64)
    minimum_karma = models.IntegerField()
    description = models.CharField(max_length=255, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ("minimum_karma",)


class Badge(models.Model):
    key = models.SlugField(max_length=32, unique=True)
    label = models.CharField(max_length=64)
    description = models.CharField(max_length=255, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)


class UserBadge(models.Model):
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="badges")
    badge = models.ForeignKey(Badge, on_delete=models.PROTECT, related_name="awarded_users")
    awarded_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        constraints = [models.UniqueConstraint(fields=["user", "badge"], name="unique_badge_per_user")]


class ReputationEvent(models.Model):
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="reputation_events")
    actor = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.PROTECT,
        related_name="reputation_actions",
        null=True,
        blank=True,
    )
    event_type = models.CharField(max_length=64, choices=ReputationEventType.choices)
    delta = models.IntegerField()
    resulting_karma = models.IntegerField()
    metadata = models.JSONField(default=dict, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ("created_at",)
        indexes = [models.Index(fields=["user", "created_at"])]
