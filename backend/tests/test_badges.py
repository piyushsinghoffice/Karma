import pytest

from apps.reputation.models import UserBadge
from services.reputation_engine import record_reputation_event


@pytest.mark.django_db
def test_first_report_badge_awarded_on_issue_creation(auth_client, image_file, civic_geography):
    auth_client.post(
        "/api/v1/issues/",
        data={
            "title": "Major pothole",
            "description": "Deep pothole near crossing",
            "category": "pothole",
            "latitude": 28.6139,
            "longitude": 77.2090,
            "address": "Connaught Place, New Delhi",
            "images": [image_file],
        },
        format="multipart",
    )

    assert UserBadge.objects.filter(user__email="citizen@example.com", badge__key="first_report").exists()


@pytest.mark.django_db
def test_trusted_voice_badge_awarded_after_karma_threshold(user):
    for index in range(8):
        record_reputation_event(
            user=user,
            actor=user,
            event_type="manual_adjustment",
            delta=10,
            metadata={"iteration": index},
        )

    assert UserBadge.objects.filter(user=user, badge__key="trusted_voice").exists()
