from rest_framework import serializers

from apps.accounts.serializers import UserSerializer
from apps.reputation.models import ReputationEvent, UserBadge


class ReputationEventSerializer(serializers.ModelSerializer):
    actor_name = serializers.CharField(source="actor.full_name", read_only=True)

    class Meta:
        model = ReputationEvent
        fields = ("id", "event_type", "delta", "resulting_karma", "metadata", "actor_name", "created_at")


class UserBadgeSerializer(serializers.ModelSerializer):
    key = serializers.CharField(source="badge.key", read_only=True)
    label = serializers.CharField(source="badge.label", read_only=True)
    description = serializers.CharField(source="badge.description", read_only=True)

    class Meta:
        model = UserBadge
        fields = ("key", "label", "description", "awarded_at")


class ReputationProfileSerializer(serializers.Serializer):
    user = UserSerializer()
    badges = UserBadgeSerializer(many=True)
    recent_events = ReputationEventSerializer(many=True)
