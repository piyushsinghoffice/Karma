import pytest
from django.urls import reverse
from rest_framework import status

from apps.comments.models import Comment
from apps.reputation.models import ReputationEvent


@pytest.mark.django_db
def test_reputation_profile_returns_events(client, user, issue):
    Comment.objects.create(issue=issue, author=user, body="Tracking this issue.")
    ReputationEvent.objects.create(
        user=user,
        actor=user,
        event_type="manual_adjustment",
        delta=3,
        resulting_karma=user.civic_karma,
        metadata={"reason": "seeded"},
    )

    response = client.get(reverse("reputation-profile", args=[user.id]))

    assert response.status_code == status.HTTP_200_OK
    assert response.json()["user"]["email"] == user.email
    assert len(response.json()["recent_events"]) >= 1

