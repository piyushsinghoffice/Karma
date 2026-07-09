from rest_framework import serializers

from apps.comments.serializers import CommentSerializer
from apps.issues.constants import IssueCategory, IssueSeverity, IssueStatus
from apps.issues.models import Issue, IssueEvent, IssueImage, IssueResolution, IssueResolutionImage
from apps.issues.services import create_issue
from apps.issues.validators import validate_uploaded_images
from apps.verification.serializers import IssueVerificationSerializer


class IssueImageSerializer(serializers.ModelSerializer):
    class Meta:
        model = IssueImage
        fields = ("id", "image", "created_at")


class IssueEventSerializer(serializers.ModelSerializer):
    actor_name = serializers.CharField(source="actor.full_name", read_only=True)

    class Meta:
        model = IssueEvent
        fields = ("id", "event_type", "from_status", "to_status", "payload", "actor_name", "created_at")


class IssueResolutionImageSerializer(serializers.ModelSerializer):
    class Meta:
        model = IssueResolutionImage
        fields = ("id", "image", "created_at")


class IssueResolutionSerializer(serializers.ModelSerializer):
    resolver_name = serializers.CharField(source="resolver.full_name", read_only=True)
    images = IssueResolutionImageSerializer(many=True, read_only=True)

    class Meta:
        model = IssueResolution
        fields = ("id", "resolver_name", "note", "verification_confidence", "created_at", "images")


class IssueListSerializer(serializers.ModelSerializer):
    reporter_name = serializers.CharField(source="reporter.full_name", read_only=True)
    images = IssueImageSerializer(many=True, read_only=True)
    state_id = serializers.IntegerField(read_only=True)
    district_id = serializers.IntegerField(read_only=True)
    constituency_id = serializers.IntegerField(read_only=True)
    ward_id = serializers.IntegerField(read_only=True)
    state_name = serializers.CharField(source="state.name", read_only=True)
    district_name = serializers.CharField(source="district.name", read_only=True)
    constituency_name = serializers.CharField(source="constituency.name", read_only=True)
    ward_name = serializers.CharField(source="ward.name", read_only=True)
    upvote_count = serializers.SerializerMethodField()
    verification_count = serializers.SerializerMethodField()
    comment_count = serializers.SerializerMethodField()

    class Meta:
        model = Issue
        fields = (
            "id",
            "title",
            "description",
            "category",
            "severity",
            "status",
            "latitude",
            "longitude",
            "address",
            "community_confidence",
            "state_id",
            "district_id",
            "constituency_id",
            "ward_id",
            "state_name",
            "district_name",
            "constituency_name",
            "ward_name",
            "reporter_name",
            "images",
            "upvote_count",
            "verification_count",
            "comment_count",
            "created_at",
        )

    def get_upvote_count(self, obj):
        return getattr(obj, "upvote_count", obj.votes.count())

    def get_verification_count(self, obj):
        return getattr(obj, "verification_count", obj.verifications.count())

    def get_comment_count(self, obj):
        return getattr(obj, "comment_count", obj.comments.count())


class IssueDetailSerializer(IssueListSerializer):
    events = IssueEventSerializer(many=True, read_only=True)
    comments = CommentSerializer(many=True, read_only=True)
    verifications = IssueVerificationSerializer(many=True, read_only=True)
    resolutions = IssueResolutionSerializer(many=True, read_only=True)

    class Meta(IssueListSerializer.Meta):
        fields = IssueListSerializer.Meta.fields + ("events", "comments", "verifications", "resolutions")


class IssueCreateSerializer(serializers.Serializer):
    title = serializers.CharField(max_length=160)
    description = serializers.CharField()
    category = serializers.ChoiceField(choices=IssueCategory.choices)
    severity = serializers.ChoiceField(choices=IssueSeverity.choices, required=False)
    latitude = serializers.FloatField()
    longitude = serializers.FloatField()
    address = serializers.CharField(max_length=255, allow_blank=True, required=False, default="")
    images = serializers.ListField(child=serializers.ImageField(), allow_empty=False, max_length=5)

    def validate_images(self, images):
        return validate_uploaded_images(images)

    def create(self, validated_data):
        request = self.context["request"]
        return create_issue(reporter=request.user, **validated_data)


class IssueStatusUpdateSerializer(serializers.Serializer):
    status = serializers.ChoiceField(
        choices=[
            IssueStatus.VERIFIED,
            IssueStatus.ACKNOWLEDGED,
            IssueStatus.IN_PROGRESS,
            IssueStatus.RESOLVED,
            IssueStatus.REOPENED,
            IssueStatus.CLOSED,
            IssueStatus.REJECTED,
        ]
    )
    reason = serializers.CharField(required=False, allow_blank=True)


class IssueResolutionCreateSerializer(serializers.Serializer):
    note = serializers.CharField(required=False, allow_blank=True)
    images = serializers.ListField(child=serializers.ImageField(), allow_empty=False, max_length=5)

    def validate_images(self, images):
        return validate_uploaded_images(images)


class IssueReopenSerializer(serializers.Serializer):
    reason = serializers.CharField(max_length=280)
