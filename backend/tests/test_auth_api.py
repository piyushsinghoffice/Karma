import pytest
from django.urls import reverse
from rest_framework import status

from apps.accounts.models import User


@pytest.mark.django_db
def test_user_registration_creates_account(client):
    response = client.post(
        reverse("rest_register"),
        data={
            "email": "new@example.com",
            "password1": "StrongPassword123",
            "password2": "StrongPassword123",
            "full_name": "New User",
        },
    )
    assert response.status_code in {status.HTTP_201_CREATED, status.HTTP_204_NO_CONTENT}
    assert User.objects.filter(email="new@example.com").exists()


@pytest.mark.django_db
def test_me_endpoint_returns_profile(auth_client, user):
    response = auth_client.get(reverse("me"))
    assert response.status_code == status.HTTP_200_OK
    assert response.json()["email"] == user.email


@pytest.mark.django_db
def test_auth_providers_endpoint_returns_expected_options(client, settings):
    settings.SOCIALACCOUNT_PROVIDERS["google"]["APP"]["client_id"] = "google-client"
    settings.SOCIALACCOUNT_PROVIDERS["google"]["APP"]["secret"] = "google-secret"
    settings.SOCIALACCOUNT_PROVIDERS["facebook"]["APP"]["client_id"] = ""
    settings.SOCIALACCOUNT_PROVIDERS["facebook"]["APP"]["secret"] = ""
    settings.SOCIALACCOUNT_PROVIDERS["apple"]["APP"]["client_id"] = "apple-client"
    settings.SOCIALACCOUNT_PROVIDERS["apple"]["APP"]["secret"] = "apple-secret"

    response = client.get(reverse("auth-providers"))

    assert response.status_code == status.HTTP_200_OK
    providers = {provider["key"]: provider for provider in response.json()["providers"]}
    assert providers["classic"]["enabled"] is True
    assert providers["google"]["enabled"] is True
    assert providers["google"]["client_id"] == "google-client"
    assert providers["google"]["response_type"] == "code"
    assert providers["google"]["exchange_path"] == "/auth/social/google/"
    assert providers["facebook"]["enabled"] is False
    assert providers["apple"]["enabled"] is True


def test_social_google_login_endpoint_is_registered():
    assert reverse("google-mobile-login") == "/api/v1/auth/social/google/"
