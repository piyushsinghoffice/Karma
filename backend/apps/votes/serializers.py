from rest_framework import serializers

from apps.votes.models import IssueVote


class IssueVoteSerializer(serializers.ModelSerializer):
    user_name = serializers.CharField(source="user.full_name", read_only=True)

    class Meta:
        model = IssueVote
        fields = ("id", "issue", "user_name", "created_at")
        read_only_fields = ("id", "user_name", "created_at")


class IssueVoteCreateSerializer(serializers.ModelSerializer):
    class Meta:
        model = IssueVote
        fields = ("issue",)
