import pytest
from django.core.management import call_command
from django.urls import reverse
from rest_framework import status

from apps.analytics.models import AnalyticsSnapshot


@pytest.mark.django_db
def test_analytics_overview_endpoint_returns_snapshot(client, civic_geography, issue):
    issue.constituency = civic_geography["constituency"]
    issue.ward = civic_geography["ward"]
    issue.district = civic_geography["district"]
    issue.state = civic_geography["state"]
    issue.save(update_fields=["state", "district", "constituency", "ward"])
    call_command("refresh_analytics")

    response = client.get(reverse("analytics-overview"))

    assert response.status_code == status.HTTP_200_OK
    assert response.json()["total_issues"] >= 1
    assert AnalyticsSnapshot.objects.filter(snapshot_key="global").exists()


@pytest.mark.django_db
def test_analytics_endpoints_can_filter_by_constituency_and_representative(client, civic_geography, issue):
    issue.constituency = civic_geography["constituency"]
    issue.ward = civic_geography["ward"]
    issue.district = civic_geography["district"]
    issue.state = civic_geography["state"]
    issue.save(update_fields=["state", "district", "constituency", "ward"])
    call_command("refresh_analytics")

    constituency_response = client.get(reverse("analytics-constituencies"), {"constituency": civic_geography["constituency"].id})
    representative_response = client.get(
        reverse("analytics-representatives"),
        {"representative": civic_geography["representative"].id},
    )

    assert constituency_response.status_code == status.HTTP_200_OK
    assert constituency_response.json()["results"][0]["constituency"] == civic_geography["constituency"].id
    assert representative_response.status_code == status.HTTP_200_OK
    assert representative_response.json()["results"][0]["representative"] == civic_geography["representative"].id
