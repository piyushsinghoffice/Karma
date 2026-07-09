from rest_framework import serializers

from apps.representatives.models import Representative


class RepresentativeSerializer(serializers.ModelSerializer):
    constituency_name = serializers.CharField(source="constituency.name", read_only=True)
    district_name = serializers.CharField(source="constituency.district.name", read_only=True)
    state_name = serializers.CharField(source="constituency.district.state.name", read_only=True)

    class Meta:
        model = Representative
        fields = (
            "id",
            "name",
            "role",
            "party",
            "constituency",
            "constituency_name",
            "district_name",
            "state_name",
            "term_start",
            "term_end",
            "is_active",
        )
