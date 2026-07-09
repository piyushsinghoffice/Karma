import pytest
from django.urls import reverse
from rest_framework import status

from apps.moderation.models import ModerationAction
from apps.reputation.models import ReputationEvent


@pytest.mark.django_db
def test_moderator_can_reject_issue(moderator_client, issue):
    response = moderator_client.post(
        reverse("moderate-issue", args=[issue.id]),
        data={"action": "reject_issue", "reason": "Spam report."},
    )

    issue.refresh_from_db()

    assert response.status_code == status.HTTP_201_CREATED
    assert issue.status == "rejected"
    assert ModerationAction.objects.filter(issue=issue, action_type="reject_issue").exists()
    assert ReputationEvent.objects.filter(user=issue.reporter, event_type="issue_rejected").exists()


@pytest.mark.django_db
def test_moderator_can_suspend_user(moderator_client, user):
    response = moderator_client.post(
        reverse("moderate-user", args=[user.id]),
        data={"action": "suspend_user", "reason": "Repeated abuse."},
    )

    user.refresh_from_db()

    assert response.status_code == status.HTTP_201_CREATED
    assert user.is_suspended is True
    assert ModerationAction.objects.filter(target_user=user, action_type="suspend_user").exists()


@pytest.mark.django_db
def test_non_moderator_cannot_use_moderation(auth_client, issue):
    response = auth_client.post(
        reverse("moderate-issue", args=[issue.id]),
        data={"action": "reject_issue", "reason": "Not allowed."},
    )

    assert response.status_code == status.HTTP_403_FORBIDDEN


@pytest.mark.django_db
def test_moderator_cannot_mark_issue_as_duplicate_of_itself(moderator_client, issue):
    response = moderator_client.post(
        reverse("moderate-issue", args=[issue.id]),
        data={"action": "mark_duplicate", "reason": "Duplicate", "duplicate_of": issue.id},
    )

    assert response.status_code == status.HTTP_400_BAD_REQUEST
    assert "cannot be marked as a duplicate of itself" in str(response.json()["duplicate_of"])


@pytest.mark.django_db
def test_moderator_cannot_mark_issue_as_duplicate_of_missing_issue(moderator_client, issue):
    response = moderator_client.post(
        reverse("moderate-issue", args=[issue.id]),
        data={"action": "mark_duplicate", "reason": "Duplicate", "duplicate_of": 999999},
    )

    assert response.status_code == status.HTTP_400_BAD_REQUEST
    assert "does not exist" in str(response.json()["duplicate_of"])


@pytest.mark.django_db
def test_suspended_user_cannot_create_issue(auth_client, user, image_file):
    user.is_suspended = True
    user.save(update_fields=["is_suspended"])

    response = auth_client.post(
        reverse("issue-list"),
        data={
            "title": "Blocked drain",
            "description": "Water accumulation near market",
            "category": "drainage",
            "latitude": 28.6139,
            "longitude": 77.2090,
            "images": [image_file],
        },
        format="multipart",
    )

    assert response.status_code == status.HTTP_403_FORBIDDEN
