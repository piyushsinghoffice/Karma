import pytest
from django.urls import reverse
from rest_framework import status

from apps.issues.models import IssueEvent
from apps.verification.models import IssueVerification


@pytest.mark.django_db
def test_two_confirmations_promote_issue_to_verified(auth_client, second_auth_client, issue):
    first = auth_client.post(
        reverse("verification-list"),
        data={"issue": issue.id, "decision": "confirm", "note": "Visible on site."},
    )
    second = second_auth_client.post(
        reverse("verification-list"),
        data={"issue": issue.id, "decision": "confirm", "note": "Confirmed with photo evidence."},
    )

    issue.refresh_from_db()

    assert first.status_code == status.HTTP_201_CREATED
    assert second.status_code == status.HTTP_201_CREATED
    assert issue.status == "verified"
    assert IssueVerification.objects.filter(issue=issue, decision="confirm").count() == 2
    assert IssueEvent.objects.filter(issue=issue, event_type="issue_verified").count() == 2
    assert IssueEvent.objects.filter(issue=issue, event_type="issue_status_changed", to_status="verified").exists()


@pytest.mark.django_db
def test_duplicate_verification_returns_existing_record(auth_client, issue):
    first = auth_client.post(
        reverse("verification-list"),
        data={"issue": issue.id, "decision": "reject", "note": "Could not verify from this location."},
    )
    second = auth_client.post(
        reverse("verification-list"),
        data={"issue": issue.id, "decision": "reject", "note": "Submitting twice should be idempotent."},
    )

    assert first.status_code == status.HTTP_201_CREATED
    assert second.status_code == status.HTTP_200_OK
    assert IssueVerification.objects.filter(issue=issue).count() == 1
