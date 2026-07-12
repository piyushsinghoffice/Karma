import pytest
from django.urls import reverse
from rest_framework import status


@pytest.mark.django_db
def test_health_endpoint_returns_ok(client):
    response = client.get(reverse("health-check"))

    assert response.status_code == status.HTTP_200_OK
    payload = response.json()
    assert payload["status"] == "ok"
    assert payload["checks"]["database"] is True


@pytest.mark.django_db
def test_health_endpoint_returns_service_unavailable_when_redis_check_fails(client, monkeypatch):
    monkeypatch.setattr("core.views.check_redis", lambda: False)

    response = client.get(reverse("health-check"))

    assert response.status_code == status.HTTP_503_SERVICE_UNAVAILABLE
    payload = response.json()
    assert payload["status"] == "degraded"
    assert payload["checks"]["database"] is True
    assert payload["checks"]["redis"] is False
