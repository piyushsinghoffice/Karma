from django.contrib import admin
from django.urls import include, path
from drf_spectacular.views import SpectacularAPIView, SpectacularSwaggerView
from rest_framework.routers import DefaultRouter

from apps.accounts.views import (
    AppleMobileLoginView,
    AuthProvidersView,
    FacebookMobileLoginView,
    GoogleMobileLoginView,
    MeView,
    ThrottledLoginView,
    ThrottledRegisterView,
)
from apps.analytics.views import ConstituencyAnalyticsView, OverviewAnalyticsView, RepresentativeAnalyticsView
from apps.comments.views import CommentViewSet
from apps.constituencies.views import ConstituencyViewSet, DistrictViewSet, StateViewSet, WardViewSet
from apps.issues.views import IssueViewSet
from apps.maps.views import MapIssueView
from apps.moderation.views import IssueModerationView, UserModerationView
from apps.notifications.views import NotificationViewSet
from apps.reputation.views import ReputationProfileView
from apps.representatives.views import RepresentativeViewSet
from apps.verification.views import IssueVerificationViewSet
from apps.votes.views import IssueVoteViewSet
from core.views import HealthCheckView, PasswordResetRedirectView

router = DefaultRouter()
router.register("issues", IssueViewSet, basename="issue")
router.register("comments", CommentViewSet, basename="comment")
router.register("votes", IssueVoteViewSet, basename="vote")
router.register("verification", IssueVerificationViewSet, basename="verification")
router.register("states", StateViewSet, basename="state")
router.register("districts", DistrictViewSet, basename="district")
router.register("constituencies", ConstituencyViewSet, basename="constituency")
router.register("wards", WardViewSet, basename="ward")
router.register("representatives", RepresentativeViewSet, basename="representative")
router.register("notifications", NotificationViewSet, basename="notification")

urlpatterns = [
    path("admin/", admin.site.urls),
    path("", include("django_prometheus.urls")),
    path("api/health/", HealthCheckView.as_view(), name="health-check"),
    path(
        "auth/password/reset/confirm/<uidb64>/<token>/",
        PasswordResetRedirectView.as_view(),
        name="password_reset_confirm",
    ),
    path("api/schema/", SpectacularAPIView.as_view(), name="schema"),
    path("api/docs/", SpectacularSwaggerView.as_view(url_name="schema"), name="swagger-ui"),
    path("api/v1/auth/login/", ThrottledLoginView.as_view(), name="rest_login"),
    path("api/v1/auth/registration/", ThrottledRegisterView.as_view(), name="rest_register"),
    path("api/v1/auth/", include("dj_rest_auth.urls")),
    path("api/v1/auth/registration/", include("dj_rest_auth.registration.urls")),
    path("api/v1/auth/me/", MeView.as_view(), name="me"),
    path("api/v1/auth/providers/", AuthProvidersView.as_view(), name="auth-providers"),
    path("api/v1/auth/social/google/", GoogleMobileLoginView.as_view(), name="google-mobile-login"),
    path("api/v1/auth/social/facebook/", FacebookMobileLoginView.as_view(), name="facebook-mobile-login"),
    path("api/v1/auth/social/apple/", AppleMobileLoginView.as_view(), name="apple-mobile-login"),
    path("api/v1/reputation/<int:user_id>/", ReputationProfileView.as_view(), name="reputation-profile"),
    path("api/v1/moderation/issues/<int:issue_id>/", IssueModerationView.as_view(), name="moderate-issue"),
    path("api/v1/moderation/users/<int:user_id>/", UserModerationView.as_view(), name="moderate-user"),
    path("api/v1/analytics/overview/", OverviewAnalyticsView.as_view(), name="analytics-overview"),
    path("api/v1/analytics/constituencies/", ConstituencyAnalyticsView.as_view(), name="analytics-constituencies"),
    path("api/v1/analytics/representatives/", RepresentativeAnalyticsView.as_view(), name="analytics-representatives"),
    path("api/v1/", include(router.urls)),
    path("api/v1/maps/issues/", MapIssueView.as_view(), name="map-issues"),
]
