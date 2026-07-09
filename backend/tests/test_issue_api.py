import pytest
from django.contrib.gis.geos import Point
from django.core.files.uploadedfile import SimpleUploadedFile
from django.urls import reverse
from rest_framework import status

from apps.issues.models import Issue, IssueEvent
from apps.reputation.models import ReputationEvent


@pytest.mark.django_db
def test_authenticated_user_can_create_issue(auth_client, image_file, civic_geography):
    response = auth_client.post(
        reverse("issue-list"),
        data={
            "title": "Large pothole near school gate",
            "description": "Dangerous pothole causing traffic issues",
            "category": "pothole",
            "latitude": 28.6139,
            "longitude": 77.2090,
            "address": "Connaught Place, New Delhi",
            "images": [image_file],
        },
        format="multipart",
    )

    assert response.status_code == status.HTTP_201_CREATED
    issue = Issue.objects.get()
    assert issue.status == "open"
    assert issue.ward == civic_geography["ward"]
    assert issue.constituency == civic_geography["constituency"]
    assert response.json()["id"] == issue.id
    assert IssueEvent.objects.filter(issue=issue, event_type="issue_created").exists()
    assert ReputationEvent.objects.filter(user=issue.reporter, event_type="issue_reported").exists()


@pytest.mark.django_db
def test_anonymous_user_cannot_create_issue(client, image_file):
    response = client.post(
        reverse("issue-list"),
        data={
            "title": "Streetlight broken",
            "description": "No lighting at junction",
            "category": "broken_streetlight",
            "latitude": 28.6139,
            "longitude": 77.2090,
            "images": [image_file],
        },
        format="multipart",
    )

    assert response.status_code == status.HTTP_401_UNAUTHORIZED


@pytest.mark.django_db
def test_public_map_endpoint_lists_issues(client, user):
    Issue.objects.create(
        reporter=user,
        title="Garbage pile",
        description="Uncleared waste on roadside",
        category="garbage",
        severity="medium",
        status="open",
        latitude=28.6139,
        longitude=77.2090,
        location=Point(77.2090, 28.6139, srid=4326),
    )

    response = client.get(reverse("map-issues"))
    assert response.status_code == status.HTTP_200_OK
    assert response.json()["count"] == 1


@pytest.mark.django_db
def test_issue_list_can_filter_by_reporter_and_verifier(client, user, second_user):
    reported_issue = Issue.objects.create(
        reporter=user,
        title="Garbage pile",
        description="Uncleared waste on roadside",
        category="garbage",
        severity="medium",
        status="open",
        latitude=28.6139,
        longitude=77.2090,
        location=Point(77.2090, 28.6139, srid=4326),
    )
    verified_issue = Issue.objects.create(
        reporter=second_user,
        title="Broken streetlight",
        description="Dark junction",
        category="broken_streetlight",
        severity="medium",
        status="open",
        latitude=28.6139,
        longitude=77.2090,
        location=Point(77.2090, 28.6139, srid=4326),
    )
    verified_issue.verifications.create(verifier=user, decision="confirm", note="Present on site")

    reporter_response = client.get(reverse("issue-list"), {"reporter": user.id})
    verifier_response = client.get(reverse("issue-list"), {"verified_by": user.id})

    assert reporter_response.status_code == status.HTTP_200_OK
    assert [item["id"] for item in reporter_response.json()["results"]] == [reported_issue.id]
    assert verifier_response.status_code == status.HTTP_200_OK
    assert [item["id"] for item in verifier_response.json()["results"]] == [verified_issue.id]


@pytest.mark.django_db
def test_issue_create_rejects_unsupported_image_types(auth_client):
    large_bmp = _large_bmp_file()

    response = auth_client.post(
        reverse("issue-list"),
        data={
            "title": "Large file issue",
            "description": "Testing image size guardrails",
            "category": "pothole",
            "latitude": 28.6139,
            "longitude": 77.2090,
            "address": "Connaught Place, New Delhi",
            "images": [large_bmp],
        },
        format="multipart",
    )

    assert response.status_code == status.HTTP_400_BAD_REQUEST
    assert "Unsupported image type" in str(response.json()["images"])


@pytest.mark.django_db
def test_issue_create_rejects_oversized_images(auth_client):
    response = auth_client.post(
        reverse("issue-list"),
        data={
            "title": "Large file issue",
            "description": "Testing image size guardrails",
            "category": "pothole",
            "latitude": 28.6139,
            "longitude": 77.2090,
            "address": "Connaught Place, New Delhi",
            "images": [_large_png_file()],
        },
        format="multipart",
    )

    assert response.status_code == status.HTTP_400_BAD_REQUEST
    assert "10 MB or smaller" in str(response.json()["images"])


def _large_bmp_file():
    from io import BytesIO

    from PIL import Image

    file_obj = BytesIO()
    image = Image.new("RGB", (2400, 2400), "red")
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
