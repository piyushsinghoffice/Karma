from rest_framework import serializers

from apps.constituencies.models import Constituency, District, State, Ward


class StateSerializer(serializers.ModelSerializer):
    class Meta:
        model = State
        fields = ("id", "name", "code")


class DistrictSerializer(serializers.ModelSerializer):
    state_name = serializers.CharField(source="state.name", read_only=True)

    class Meta:
        model = District
        fields = ("id", "name", "state", "state_name")


class ConstituencySerializer(serializers.ModelSerializer):
    district_name = serializers.CharField(source="district.name", read_only=True)
    state_name = serializers.CharField(source="district.state.name", read_only=True)

    class Meta:
        model = Constituency
        fields = ("id", "name", "code", "district", "district_name", "state_name")


class WardSerializer(serializers.ModelSerializer):
    constituency_name = serializers.CharField(source="constituency.name", read_only=True)

    class Meta:
        model = Ward
        fields = ("id", "name", "number", "constituency", "constituency_name")
