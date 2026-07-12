import os

from django.conf import settings
from django.db import transaction
from allauth.socialaccount.providers.oauth2.client import OAuth2Client
from dj_rest_auth.views import LoginView
from dj_rest_auth.registration.views import RegisterView
from dj_rest_auth.registration.views import SocialLoginView
from rest_framework import serializers, status
from rest_framework.authtoken.models import Token
from rest_framework.generics import RetrieveAPIView
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.throttling import ScopedRateThrottle
from rest_framework.views import APIView

from apps.accounts.serializers import AuthProviderSerializer, ProviderSocialLoginSerializer, UserSerializer
from apps.accounts.models import User


class MeView(RetrieveAPIView):
    serializer_class = UserSerializer
    permission_classes = [IsAuthenticated]

    def get_object(self):
        return self.request.user


class AuthProvidersView(APIView):
    permission_classes = [AllowAny]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "auth"

    def get(self, request):
        providers = [
            {"key": "classic", "label": "Email and Password", "kind": "classic", "enabled": True},
            _provider_payload(
                "google",
                label="Google",
                authorize_url="https://accounts.google.com/o/oauth2/v2/auth",
                scopes=["openid", "profile", "email"],
            ),
            _provider_payload(
                "facebook",
                label="Facebook",
                authorize_url="https://www.facebook.com/v19.0/dialog/oauth",
                scopes=["email", "public_profile"],
            ),
            _provider_payload(
                "apple",
                label="Apple",
                authorize_url="https://appleid.apple.com/auth/authorize",
                scopes=["name", "email"],
            ),
        ]
        serializer = AuthProviderSerializer(providers, many=True)
        return Response({"providers": serializer.data})


class GoogleMobileLoginView(APIView):
    permission_classes = [AllowAny]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "auth"

    class InputSerializer(serializers.Serializer):
        id_token = serializers.CharField()

    def post(self, request, *args, **kwargs):
        serializer = self.InputSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        try:
            payload = verify_google_identity_token(serializer.validated_data["id_token"])
        except ValueError as exc:
            return Response({"detail": str(exc)}, status=status.HTTP_400_BAD_REQUEST)

        email = payload.get("email", "").strip().lower()
        if not email:
            return Response({"detail": "Google did not return an email address."}, status=status.HTTP_400_BAD_REQUEST)
        if payload.get("email_verified") is not True:
            return Response({"detail": "Google email address is not verified."}, status=status.HTTP_400_BAD_REQUEST)

        full_name = payload.get("name") or email.split("@", 1)[0]
        with transaction.atomic():
            user, created = User.objects.get_or_create(email=email, defaults={"full_name": full_name})
            if created:
                user.set_unusable_password()
                user.save(update_fields=["password"])
            elif not user.full_name and full_name:
                user.full_name = full_name
                user.save(update_fields=["full_name", "updated_at"])
            token, _ = Token.objects.get_or_create(user=user)

        return Response({"key": token.key})


class FacebookMobileLoginView(SocialLoginView):
    permission_classes = [AllowAny]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "auth"

    class InputSerializer(serializers.Serializer):
        access_token = serializers.CharField()

    def post(self, request, *args, **kwargs):
        serializer = self.InputSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        try:
            payload = verify_facebook_access_token(serializer.validated_data["access_token"])
        except ValueError as exc:
            return Response({"detail": str(exc)}, status=status.HTTP_400_BAD_REQUEST)

        email = payload.get("email", "").strip().lower()
        if not email:
            return Response(
                {"detail": "Facebook did not return an email address. Confirm the email permission is approved."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        full_name = payload.get("name") or email.split("@", 1)[0]
        with transaction.atomic():
            user, created = User.objects.get_or_create(email=email, defaults={"full_name": full_name})
            if created:
                user.set_unusable_password()
                user.save(update_fields=["password"])
            elif not user.full_name and full_name:
                user.full_name = full_name
                user.save(update_fields=["full_name", "updated_at"])
            token, _ = Token.objects.get_or_create(user=user)

        return Response({"key": token.key})


class AppleMobileLoginView(SocialLoginView):
    permission_classes = [AllowAny]
    serializer_class = ProviderSocialLoginSerializer
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "auth"

    def dispatch(self, request, *args, **kwargs):
        # Apple provider imports crash this container if loaded at module import time.
        from allauth.socialaccount.providers.apple.client import AppleOAuth2Client
        from allauth.socialaccount.providers.apple.views import AppleOAuth2Adapter

        self.adapter_class = AppleOAuth2Adapter
        self.client_class = AppleOAuth2Client
        return super().dispatch(request, *args, **kwargs)


class ThrottledLoginView(LoginView):
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "auth"


class ThrottledRegisterView(RegisterView):
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "auth"


def _social_provider_enabled(provider_name: str) -> bool:
    provider = settings.SOCIALACCOUNT_PROVIDERS.get(provider_name, {})
    app = provider.get("APP", {})
    if provider_name == "google":
        return bool(_google_client_ids())
    return bool(app.get("client_id") and app.get("secret"))


def _provider_payload(provider_name: str, *, label: str, authorize_url: str, scopes: list[str]) -> dict:
    provider = settings.SOCIALACCOUNT_PROVIDERS.get(provider_name, {})
    app = provider.get("APP", {})
    enabled = _social_provider_enabled(provider_name)
    google_ids = _google_client_ids() if provider_name == "google" else {}
    return {
        "key": provider_name,
        "label": label,
        "kind": "social",
        "enabled": enabled,
        "configuration_hint": "" if enabled else _provider_configuration_hint(provider_name),
        "client_id": google_ids.get("web", app.get("client_id", "")) if enabled else "",
        "ios_client_id": google_ids.get("ios", "") if enabled else "",
        "android_client_id": google_ids.get("android", "") if enabled else "",
        "web_client_id": google_ids.get("web", "") if enabled else "",
        "authorize_url": authorize_url if enabled else "",
        "scopes": scopes if enabled else [],
        "response_type": "code",
        "exchange_path": f"/auth/social/{provider_name}/",
        "use_pkce": True,
    }


def _provider_configuration_hint(provider_name: str) -> str:
    hints = {
        "google": "Set GOOGLE_IOS_CLIENT_ID, GOOGLE_ANDROID_CLIENT_ID, or GOOGLE_WEB_CLIENT_ID in the backend environment.",
        "facebook": "Set FACEBOOK_APP_ID and FACEBOOK_APP_SECRET in the backend environment.",
        "apple": "Set APPLE_CLIENT_ID, APPLE_TEAM_ID, APPLE_KEY_ID, and APPLE_PRIVATE_KEY in the backend environment.",
    }
    return hints.get(provider_name, "")


def _google_client_ids() -> dict[str, str]:
    return {
        "ios": os_value("GOOGLE_IOS_CLIENT_ID"),
        "android": os_value("GOOGLE_ANDROID_CLIENT_ID"),
        "web": os_value("GOOGLE_WEB_CLIENT_ID") or os_value("GOOGLE_CLIENT_ID"),
    }


def _google_audiences() -> list[str]:
    return [client_id for client_id in _google_client_ids().values() if client_id]


def os_value(name: str) -> str:
    return os.getenv(name, "")


def verify_google_identity_token(token: str) -> dict:
    from google.auth.transport import requests as google_requests
    from google.oauth2 import id_token as google_id_token

    audiences = _google_audiences()
    if not audiences:
        raise ValueError("Google authentication is not configured.")

    request = google_requests.Request()
    last_error: Exception | None = None
    for audience in audiences:
        try:
            return google_id_token.verify_oauth2_token(token, request, audience)
        except ValueError as exc:
            last_error = exc
    raise ValueError("Invalid Google identity token.") from last_error


def verify_facebook_access_token(token: str) -> dict:
    import requests

    app_id = os_value("FACEBOOK_APP_ID")
    app_secret = os_value("FACEBOOK_APP_SECRET")
    if not app_id or not app_secret:
        raise ValueError("Facebook authentication is not configured.")

    app_access_token = f"{app_id}|{app_secret}"
    try:
        debug_response = requests.get(
            "https://graph.facebook.com/debug_token",
            params={"input_token": token, "access_token": app_access_token},
            timeout=10,
        )
        debug_response.raise_for_status()
    except requests.RequestException as exc:
        raise ValueError("Could not validate Facebook access token.") from exc
    debug_payload = debug_response.json().get("data", {})
    if debug_payload.get("is_valid") is not True:
        raise ValueError("Invalid Facebook access token.")
    if str(debug_payload.get("app_id")) != str(app_id):
        raise ValueError("Facebook access token was issued for a different app.")

    try:
        profile_response = requests.get(
            "https://graph.facebook.com/me",
            params={"fields": "id,name,email", "access_token": token},
            timeout=10,
        )
        profile_response.raise_for_status()
    except requests.RequestException as exc:
        raise ValueError("Could not fetch Facebook profile.") from exc
    profile_payload = profile_response.json()
    if debug_payload.get("user_id") and str(profile_payload.get("id")) != str(debug_payload["user_id"]):
        raise ValueError("Facebook token user mismatch.")
    return profile_payload
