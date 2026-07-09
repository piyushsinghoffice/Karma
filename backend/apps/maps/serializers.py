from rest_framework import serializers

from apps.issues.models import Issue


class MapIssueSerializer(serializers.ModelSerializer):
    class Meta:
        model = Issue
        fields = (
            "id",
            "title",
            "category",
            "status",
            "severity",
            "latitude",
            "longitude",
            "community_confidence",
            "created_at",
        )
