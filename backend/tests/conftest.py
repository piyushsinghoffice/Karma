import io
from datetime import date

import pytest
from django.contrib.gis.geos import MultiPolygon, Point, Polygon
from django.core.files.uploadedfile import SimpleUploadedFile
from PIL import Image
from rest_framework.authtoken.models import Token
from rest_framework.test import APIClient

from apps.accounts.models import User, UserRole
from apps.constituencies.models import Constituency, District, State, Ward
from apps.issues.models import Issue
from apps.representatives.models import Representative
from services.reputation_engine import seed_default_badges, seed_default_trust_levels


@pytest.fixture
def user(db):
    seed_default_trust_levels()
    seed_default_badges()
    return User.objects.create_user(email="citizen@example.com", password="secret123", full_name="Test Citizen")


@pytest.fixture
def auth_client(user):
    token, _ = Token.objects.get_or_create(user=user)
    client = APIClient()
    client.credentials(HTTP_AUTHORIZATION=f"Token {token.key}")
    return client


@pytest.fixture
def second_user(db):
    seed_default_badges()
    return User.objects.create_user(email="verifier@example.com", password="secret123", full_name="Verifier Citizen")


@pytest.fixture
def moderator(db):
    seed_default_trust_levels()
    seed_default_badges()
    return User.objects.create_user(
        email="moderator@example.com",
        password="secret123",
        full_name="Moderator",
        role=UserRole.MODERATOR,
    )


@pytest.fixture
def moderator_client(moderator):
    token, _ = Token.objects.get_or_create(user=moderator)
    client = APIClient()
    client.credentials(HTTP_AUTHORIZATION=f"Token {token.key}")
    return client


@pytest.fixture
def second_auth_client(second_user):
    token, _ = Token.objects.get_or_create(user=second_user)
    client = APIClient()
    client.credentials(HTTP_AUTHORIZATION=f"Token {token.key}")
    return client


@pytest.fixture
def issue(user):
    return Issue.objects.create(
        reporter=user,
        title="Open drainage issue",
        description="Drain cover is broken and water is overflowing",
        category="drainage",
        severity="high",
        status="open",
        latitude=28.6139,
        longitude=77.2090,
        address="Ward 42, New Delhi",
        location=Point(77.2090, 28.6139, srid=4326),
    )


@pytest.fixture
def civic_geography(db):
    state = State.objects.create(name="Delhi", code="DL", boundary=_multipolygon(76.95, 28.40, 77.35, 28.90))
    district = District.objects.create(
        state=state,
        name="New Delhi",
        boundary=_multipolygon(77.10, 28.52, 77.28, 28.68),
    )
    constituency = Constituency.objects.create(
        district=district,
        name="New Delhi Central",
        code="ND-01",
        boundary=_multipolygon(77.12, 28.54, 77.24, 28.66),
    )
    ward = Ward.objects.create(
        constituency=constituency,
        name="Connaught Place Ward",
        number="42",
        boundary=_multipolygon(77.16, 28.60, 77.23, 28.64),
    )
    representative = Representative.objects.create(
        constituency=constituency,
        name="Asha Mehra",
        role="councillor",
        party="Independent",
        term_start=date(2025, 1, 1),
        is_active=True,
    )
    return {
        "state": state,
        "district": district,
        "constituency": constituency,
        "ward": ward,
        "representative": representative,
    }


def _multipolygon(west: float, south: float, east: float, north: float) -> MultiPolygon:
    polygon = Polygon.from_bbox((west, south, east, north))
    polygon.srid = 4326
    return MultiPolygon(polygon, srid=4326)


@pytest.fixture
def image_file():
    file_obj = io.BytesIO()
    image = Image.new("RGB", (100, 100), "red")
    image.save(file_obj, format="JPEG")
    file_obj.seek(0)
    return SimpleUploadedFile("issue.jpg", file_obj.read(), content_type="image/jpeg")
