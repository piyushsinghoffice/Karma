from rest_framework import serializers

from apps.analytics.models import AnalyticsSnapshot, ConstituencyAnalytics, RepresentativeAnalytics


class AnalyticsSnapshotSerializer(serializers.ModelSerializer):
    class Meta:
        model = AnalyticsSnapshot
        fields = (
            "snapshot_key",
            "total_issues",
            "open_issues",
            "resolved_issues",
            "resolution_rate",
            "average_resolution_hours",
            "top_categories",
            "refreshed_at",
        )


class ConstituencyAnalyticsSerializer(serializers.ModelSerializer):
    constituency_name = serializers.CharField(source="constituency.name", read_only=True)

    class Meta:
        model = ConstituencyAnalytics
        fields = (
            "constituency",
            "constituency_name",
            "total_issues",
            "open_issues",
            "resolved_issues",
            "resolution_rate",
            "average_resolution_hours",
            "top_category",
            "refreshed_at",
        )


class RepresentativeAnalyticsSerializer(serializers.ModelSerializer):
    representative_name = serializers.CharField(source="representative.name", read_only=True)

    class Meta:
        model = RepresentativeAnalytics
        fields = (
            "representative",
            "representative_name",
            "total_issues",
            "open_issues",
            "resolved_issues",
            "resolution_rate",
            "average_resolution_hours",
            "refreshed_at",
        )
