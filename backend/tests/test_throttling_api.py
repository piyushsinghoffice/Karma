from copy import deepcopy
from io import BytesIO
import os

import pytest
from django.conf import settings as django_settings
from django.core.cache import cache
from django.core.files.uploadedfile import SimpleUploadedFile
from django.urls import reverse
from PIL import Image
from rest_framework import status
from rest_framework.throttling import ScopedRateThrottle

REST_FRAMEWORK_FOR_THROTTLE_TESTS = deepcopy(django_settings.REST_FRAMEWORK)
REST_FRAMEWORK_FOR_THROTTLE_TESTS["DEFAULT_THROTTLE_RATES"] = {
    **REST_FRAMEWORK_FOR_THROTTLE_TESTS.get("DEFAULT_THROTTLE_RATES", {}),
    "auth": "2/min",
    "issue_write": "2/min",
    "comment_write": "2/min",
    "vote_write": "2/min",
    "verification_write": "2/min",
}


@pytest.fixture
def throttled_rates(monkeypatch):
    monkeypatch.setattr(
        ScopedRateThrottle,
        "THROTTLE_RATES",
        REST_FRAMEWORK_FOR_THROTTLE_TESTS["DEFAULT_THROTTLE_RATES"],
        raising=False,
    )
    cache.clear()


@pytest.mark.django_db
def test_login_is_throttled_after_repeated_attempts(client, user, throttled_rates):
    first = client.post(reverse("rest_login"), data={"email": user.email, "password": "wrong-password"})
    second = client.post(reverse("rest_login"), data={"email": user.email, "password": "wrong-password"})
    third = client.post(reverse("rest_login"), data={"email": user.email, "password": "wrong-password"})

    assert first.status_code == status.HTTP_400_BAD_REQUEST
    assert second.status_code == status.HTTP_400_BAD_REQUEST
    assert third.status_code == status.HTTP_429_TOO_MANY_REQUESTS


@pytest.mark.django_db
def test_issue_create_is_throttled_after_limit(auth_client, throttled_rates):
    for _ in range(2):
        response = auth_client.post(
            reverse("issue-list"),
            data={
                "title": "Repeated issue",
                "description": "Throttle test",
                "category": "pothole",
                "latitude": 28.6139,
                "longitude": 77.2090,
                "images": [_fresh_image_file()],
            },
            format="multipart",
        )
        assert response.status_code == status.HTTP_201_CREATED

    third = auth_client.post(
        reverse("issue-list"),
        data={
            "title": "Repeated issue 3",
            "description": "Throttle test",
            "category": "pothole",
            "latitude": 28.6139,
            "longitude": 77.2090,
            "images": [_fresh_image_file()],
        },
        format="multipart",
    )

    assert third.status_code == status.HTTP_429_TOO_MANY_REQUESTS


@pytest.mark.django_db
def test_comment_vote_and_verification_are_throttled_after_limit(auth_client, issue, throttled_rates):
    first_comment = auth_client.post(reverse("comment-list"), data={"issue": issue.id, "body": "Comment one"})
    second_comment = auth_client.post(reverse("comment-list"), data={"issue": issue.id, "body": "Comment two"})
    third_comment = auth_client.post(reverse("comment-list"), data={"issue": issue.id, "body": "Comment three"})

    assert first_comment.status_code == status.HTTP_201_CREATED
    assert second_comment.status_code == status.HTTP_201_CREATED
    assert third_comment.status_code == status.HTTP_429_TOO_MANY_REQUESTS

    cache.clear()
    first_vote = auth_client.post(reverse("vote-list"), data={"issue": issue.id})
    second_vote = auth_client.post(reverse("vote-list"), data={"issue": issue.id + 1000})
    third_vote = auth_client.post(reverse("vote-list"), data={"issue": issue.id + 1001})

    assert first_vote.status_code in {status.HTTP_201_CREATED, status.HTTP_400_BAD_REQUEST}
    assert second_vote.status_code == status.HTTP_400_BAD_REQUEST
    assert third_vote.status_code == status.HTTP_429_TOO_MANY_REQUESTS

    cache.clear()
    first_verification = auth_client.post(
        reverse("verification-list"),
        data={"issue": issue.id, "decision": "confirm", "note": "One"},
    )
    second_verification = auth_client.post(
        reverse("verification-list"),
        data={"issue": issue.id + 1000, "decision": "confirm", "note": "Two"},
    )
    third_verification = auth_client.post(
        reverse("verification-list"),
        data={"issue": issue.id + 1001, "decision": "confirm", "note": "Three"},
    )

    assert first_verification.status_code in {status.HTTP_201_CREATED, status.HTTP_200_OK}
    assert second_verification.status_code == status.HTTP_400_BAD_REQUEST
    assert third_verification.status_code == status.HTTP_429_TOO_MANY_REQUESTS


def _fresh_image_file():
    file_obj = BytesIO()
    image = Image.frombytes("RGB", (200, 200), os.urandom(200 * 200 * 3))
    image.save(file_obj, format="JPEG")
    file_obj.seek(0)
    return SimpleUploadedFile("issue.jpg", file_obj.read(), content_type="image/jpeg")
