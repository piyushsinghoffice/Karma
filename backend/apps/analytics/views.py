from rest_framework.generics import ListAPIView, RetrieveAPIView
from rest_framework.permissions import AllowAny

from apps.analytics.models import AnalyticsSnapshot, ConstituencyAnalytics, RepresentativeAnalytics
from apps.analytics.serializers import (
    AnalyticsSnapshotSerializer,
    ConstituencyAnalyticsSerializer,
    RepresentativeAnalyticsSerializer,
)


class OverviewAnalyticsView(RetrieveAPIView):
    permission_classes = [AllowAny]
    serializer_class = AnalyticsSnapshotSerializer

    def get_object(self):
        return AnalyticsSnapshot.objects.get(snapshot_key="global")


class ConstituencyAnalyticsView(ListAPIView):
    permission_classes = [AllowAny]
    serializer_class = ConstituencyAnalyticsSerializer
    queryset = ConstituencyAnalytics.objects.select_related("constituency").order_by("-total_issues")
    filterset_fields = ("constituency",)


class RepresentativeAnalyticsView(ListAPIView):
    permission_classes = [AllowAny]
    serializer_class = RepresentativeAnalyticsSerializer
    queryset = RepresentativeAnalytics.objects.select_related("representative").order_by("-total_issues")
    filterset_fields = ("representative",)
