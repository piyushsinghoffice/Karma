from django.conf import settings
from allauth.socialaccount.providers.oauth2.client import OAuth2Client
from dj_rest_auth.views import LoginView
from dj_rest_auth.registration.views import RegisterView
from dj_rest_auth.registration.views import SocialLoginView
from rest_framework.generics import RetrieveAPIView
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.throttling import ScopedRateThrottle
from rest_framework.views import APIView

from apps.accounts.serializers import AuthProviderSerializer, ProviderSocialLoginSerializer, UserSerializer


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


class GoogleMobileLoginView(SocialLoginView):
    permission_classes = [AllowAny]
    serializer_class = ProviderSocialLoginSerializer
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "auth"

    def dispatch(self, request, *args, **kwargs):
        from allauth.socialaccount.providers.google.views import GoogleOAuth2Adapter

        self.adapter_class = GoogleOAuth2Adapter
        self.client_class = OAuth2Client
        return super().dispatch(request, *args, **kwargs)


class FacebookMobileLoginView(SocialLoginView):
    permission_classes = [AllowAny]
    serializer_class = ProviderSocialLoginSerializer
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "auth"

    def dispatch(self, request, *args, **kwargs):
        from allauth.socialaccount.providers.facebook.views import FacebookOAuth2Adapter

        self.adapter_class = FacebookOAuth2Adapter
        self.client_class = OAuth2Client
        return super().dispatch(request, *args, **kwargs)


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
    return bool(app.get("client_id") and app.get("secret"))


def _provider_payload(provider_name: str, *, label: str, authorize_url: str, scopes: list[str]) -> dict:
    provider = settings.SOCIALACCOUNT_PROVIDERS.get(provider_name, {})
    app = provider.get("APP", {})
    enabled = _social_provider_enabled(provider_name)
    return {
        "key": provider_name,
        "label": label,
        "kind": "social",
        "enabled": enabled,
        "client_id": app.get("client_id", "") if enabled else "",
        "authorize_url": authorize_url if enabled else "",
        "scopes": scopes if enabled else [],
        "response_type": "code",
        "exchange_path": f"/auth/social/{provider_name}/",
        "use_pkce": True,
    }
