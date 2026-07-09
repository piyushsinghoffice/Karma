import pytest
from django.core.files.uploadedfile import SimpleUploadedFile
from django.urls import reverse
from rest_framework import status

from apps.issues.models import IssueEvent, IssueResolution
from apps.notifications.models import Notification


@pytest.mark.django_db
def test_authenticated_user_can_resolve_issue(auth_client, second_user, issue, image_file):
    issue.reporter = second_user
    issue.save(update_fields=["reporter"])

    response = auth_client.post(
        reverse("issue-resolve", args=[issue.id]),
        data={"note": "Crew repaired the drainage cover.", "images": [image_file]},
        format="multipart",
    )

    issue.refresh_from_db()

    assert response.status_code == status.HTTP_200_OK
    assert issue.status == "resolved"
    assert IssueResolution.objects.filter(issue=issue).exists()
    assert IssueEvent.objects.filter(issue=issue, event_type="issue_resolved").exists()
    assert Notification.objects.filter(user=issue.reporter, type="issue_status").exists()


@pytest.mark.django_db
def test_authenticated_user_can_reopen_issue(auth_client, issue):
    issue.status = "resolved"
    issue.save(update_fields=["status"])

    response = auth_client.post(
        reverse("issue-reopen", args=[issue.id]),
        data={"reason": "The water leakage started again after two days."},
    )

    issue.refresh_from_db()

    assert response.status_code == status.HTTP_200_OK
    assert issue.status == "reopened"
    assert IssueEvent.objects.filter(issue=issue, event_type="issue_reopened").exists()


@pytest.mark.django_db
def test_issue_resolution_rejects_unsupported_image_types(auth_client, second_user, issue):
    issue.reporter = second_user
    issue.save(update_fields=["reporter"])

    response = auth_client.post(
        reverse("issue-resolve", args=[issue.id]),
        data={"note": "Crew repaired the drainage cover.", "images": [_large_bmp_file()]},
        format="multipart",
    )

    assert response.status_code == status.HTTP_400_BAD_REQUEST
    assert "Unsupported image type" in str(response.json()["images"])


@pytest.mark.django_db
def test_issue_resolution_rejects_oversized_images(auth_client, second_user, issue):
    issue.reporter = second_user
    issue.save(update_fields=["reporter"])

    response = auth_client.post(
        reverse("issue-resolve", args=[issue.id]),
        data={"note": "Crew repaired the drainage cover.", "images": [_large_png_file()]},
        format="multipart",
    )

    assert response.status_code == status.HTTP_400_BAD_REQUEST
    assert "10 MB or smaller" in str(response.json()["images"])


def _large_bmp_file():
    from io import BytesIO

    from PIL import Image

    file_obj = BytesIO()
    image = Image.new("RGB", (2400, 2400), "blue")
    image.save(file_obj, format="BMP")
    file_obj.seek(0)
    return SimpleUploadedFile("large.bmp", file_obj.read(), content_type="image/bmp")


def _large_png_file():
    from io import BytesIO
    import os

    from PIL import Image

    file_obj = BytesIO()
    image = Image.frombytes("RGB", (2200, 2200), os.urandom(2200 * 2200 * 3))
    image.save(file_obj, format="PNG")
    file_obj.seek(0)
    return SimpleUploadedFile("large.png", file_obj.read(), content_type="image/png")
