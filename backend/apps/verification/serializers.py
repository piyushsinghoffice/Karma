from rest_framework import serializers

from apps.verification.constants import VerificationDecision
from apps.verification.models import IssueVerification


class IssueVerificationSerializer(serializers.ModelSerializer):
    verifier_name = serializers.CharField(source="verifier.full_name", read_only=True)

    class Meta:
        model = IssueVerification
        fields = ("id", "issue", "verifier_name", "decision", "note", "created_at")
        read_only_fields = ("id", "verifier_name", "created_at")


class IssueVerificationCreateSerializer(serializers.ModelSerializer):
    decision = serializers.ChoiceField(choices=VerificationDecision.choices)

    class Meta:
        model = IssueVerification
        fields = ("issue", "decision", "note")
