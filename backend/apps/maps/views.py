from rest_framework.generics import ListAPIView

from apps.issues.models import Issue
from apps.maps.serializers import MapIssueSerializer


class MapIssueView(ListAPIView):
    serializer_class = MapIssueSerializer

    def get_queryset(self):
        queryset = Issue.objects.all()
        category = self.request.query_params.get("category")
        status_value = self.request.query_params.get("status")
        if category:
            queryset = queryset.filter(category=category)
        if status_value:
            queryset = queryset.filter(status=status_value)
        bbox = self.request.query_params.get("bbox")
        if bbox:
            west, south, east, north = [float(value) for value in bbox.split(",")]
            queryset = queryset.filter(
                longitude__gte=west,
                longitude__lte=east,
                latitude__gte=south,
                latitude__lte=north,
            )
        return queryset.order_by("-created_at")
