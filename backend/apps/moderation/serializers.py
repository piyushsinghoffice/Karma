from rest_framework import serializers

from apps.issues.models import Issue
from apps.moderation.constants import ModerationActionType
from apps.moderation.models import ModerationAction


class ModerationActionSerializer(serializers.ModelSerializer):
    moderator_name = serializers.CharField(source="moderator.full_name", read_only=True)

    class Meta:
        model = ModerationAction
        fields = (
            "id",
            "moderator_name",
            "target_user",
            "issue",
            "action_type",
            "reason",
            "metadata",
            "created_at",
        )


class IssueModerationSerializer(serializers.Serializer):
    action = serializers.ChoiceField(
        choices=[ModerationActionType.REJECT_ISSUE, ModerationActionType.MARK_DUPLICATE]
    )
    reason = serializers.CharField(max_length=280)
    duplicate_of = serializers.IntegerField(required=False)

    def validate(self, attrs):
        if attrs["action"] == ModerationActionType.MARK_DUPLICATE and not attrs.get("duplicate_of"):
            raise serializers.ValidationError({"duplicate_of": "This field is required for duplicate actions."})
        issue = self.context.get("issue")
        duplicate_of = attrs.get("duplicate_of")
        if attrs["action"] == ModerationActionType.MARK_DUPLICATE and duplicate_of:
            if issue and issue.id == duplicate_of:
                raise serializers.ValidationError({"duplicate_of": "An issue cannot be marked as a duplicate of itself."})
            if not Issue.objects.filter(pk=duplicate_of).exists():
                raise serializers.ValidationError({"duplicate_of": "The referenced duplicate issue does not exist."})
        return attrs


class UserModerationSerializer(serializers.Serializer):
    action = serializers.ChoiceField(
        choices=[ModerationActionType.SUSPEND_USER, ModerationActionType.RESTORE_USER]
    )
    reason = serializers.CharField(max_length=280)
