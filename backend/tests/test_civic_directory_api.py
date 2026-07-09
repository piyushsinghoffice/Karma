import pytest
from django.urls import reverse
from rest_framework import status


@pytest.mark.django_db
def test_public_representatives_endpoint_lists_seeded_records(client, civic_geography):
    response = client.get(reverse("representative-list"))

    assert response.status_code == status.HTTP_200_OK
    assert response.json()["count"] == 1
    assert response.json()["results"][0]["name"] == civic_geography["representative"].name


@pytest.mark.django_db
def test_public_constituencies_endpoint_lists_seeded_records(client, civic_geography):
    response = client.get(reverse("constituency-list"))

    assert response.status_code == status.HTTP_200_OK
    assert response.json()["count"] == 1
    assert response.json()["results"][0]["name"] == civic_geography["constituency"].name
