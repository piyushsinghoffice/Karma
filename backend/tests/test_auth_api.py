from unittest.mock import patch

import pytest
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APIClient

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
def test_user_registration_accepts_json_without_csrf_token():
    client = APIClient(enforce_csrf_checks=True)
    response = client.post(
        reverse("rest_register"),
        data={
            "email": "json-new@example.com",
            "password1": "StrongPassword123",
            "password2": "StrongPassword123",
            "full_name": "JSON User",
        },
        format="json",
    )
    assert response.status_code in {status.HTTP_201_CREATED, status.HTTP_204_NO_CONTENT}
    assert User.objects.filter(email="json-new@example.com").exists()


@pytest.mark.django_db
def test_me_endpoint_returns_profile(auth_client, user):
    response = auth_client.get(reverse("me"))
    assert response.status_code == status.HTTP_200_OK
    assert response.json()["email"] == user.email


@pytest.mark.django_db
def test_auth_providers_endpoint_returns_expected_options(client, settings, monkeypatch):
    monkeypatch.setenv("GOOGLE_IOS_CLIENT_ID", "google-ios-client")
    monkeypatch.setenv("GOOGLE_WEB_CLIENT_ID", "google-web-client")
    settings.SOCIALACCOUNT_PROVIDERS["google"]["APP"]["client_id"] = "google-client"
    settings.SOCIALACCOUNT_PROVIDERS["google"]["APP"]["secret"] = "google-secret"
    settings.SOCIALACCOUNT_PROVIDERS["facebook"]["APP"]["client_id"] = ""
    settings.SOCIALACCOUNT_PROVIDERS["facebook"]["APP"]["secret"] = ""

    response = client.get(reverse("auth-providers"))

    assert response.status_code == status.HTTP_200_OK
    providers = {provider["key"]: provider for provider in response.json()["providers"]}
    assert providers["classic"]["enabled"] is True
    assert providers["google"]["enabled"] is True
    assert providers["google"]["configuration_hint"] == ""
    assert providers["google"]["client_id"] == "google-web-client"
    assert providers["google"]["ios_client_id"] == "google-ios-client"
    assert providers["google"]["web_client_id"] == "google-web-client"
    assert providers["google"]["response_type"] == "code"
    assert providers["google"]["exchange_path"] == "/auth/social/google/"
    assert providers["facebook"]["enabled"] is False
    assert providers["facebook"]["configuration_hint"] == "Set FACEBOOK_APP_ID and FACEBOOK_APP_SECRET in the backend environment."
    assert "apple" not in providers


def test_social_google_login_endpoint_is_registered():
    assert reverse("google-mobile-login") == "/api/v1/auth/social/google/"


def test_social_facebook_login_endpoint_is_registered():
    assert reverse("facebook-mobile-login") == "/api/v1/auth/social/facebook/"


@pytest.mark.django_db
def test_social_google_login_accepts_verified_identity_token(client):
    with patch(
        "apps.accounts.views.verify_google_identity_token",
        return_value={"email": "new-google@example.com", "email_verified": True, "name": "Google User"},
    ):
        response = client.post(reverse("google-mobile-login"), data={"id_token": "valid-id-token"})

    assert response.status_code == status.HTTP_200_OK
    assert response.json()["key"]
    user = User.objects.get(email="new-google@example.com")
    assert user.full_name == "Google User"
    assert user.has_usable_password() is False


@pytest.mark.django_db
def test_social_facebook_login_accepts_verified_access_token(client):
    with patch(
        "apps.accounts.views.verify_facebook_access_token",
        return_value={"email": "new-facebook@example.com", "name": "Facebook User", "id": "facebook-user-id"},
    ):
        response = client.post(reverse("facebook-mobile-login"), data={"access_token": "valid-access-token"})

    assert response.status_code == status.HTTP_200_OK
    assert response.json()["key"]
    user = User.objects.get(email="new-facebook@example.com")
    assert user.full_name == "Facebook User"
    assert user.has_usable_password() is False


@pytest.mark.django_db
def test_social_facebook_login_rejects_profile_without_email(client):
    with patch(
        "apps.accounts.views.verify_facebook_access_token",
        return_value={"name": "Facebook User", "id": "facebook-user-id"},
    ):
        response = client.post(reverse("facebook-mobile-login"), data={"access_token": "valid-access-token"})

    assert response.status_code == status.HTTP_400_BAD_REQUEST
    assert response.json()["detail"] == "Facebook did not return an email address. Confirm the email permission is approved."


@pytest.mark.django_db
def test_password_reset_endpoint_accepts_email(client, user):
    response = client.post("/api/v1/auth/password/reset/", data={"email": user.email})

    assert response.status_code in {status.HTTP_200_OK, status.HTTP_201_CREATED, status.HTTP_204_NO_CONTENT}


def test_password_reset_confirm_redirect_route_is_registered():
    assert reverse("password_reset_confirm", args=["uid", "token"]) == "/auth/password/reset/confirm/uid/token/"


@pytest.mark.django_db
def test_authenticated_user_can_change_password(auth_client, user):
    response = auth_client.post(
        "/api/v1/auth/password/change/",
        data={
            "old_password": "secret123",
            "new_password1": "NewSecret12345",
            "new_password2": "NewSecret12345",
        },
    )

    assert response.status_code in {status.HTTP_200_OK, status.HTTP_201_CREATED, status.HTTP_204_NO_CONTENT}
    user.refresh_from_db()
    assert user.check_password("NewSecret12345") is True
