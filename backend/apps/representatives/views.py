from rest_framework import mixins, viewsets
from rest_framework.permissions import AllowAny

from apps.representatives.models import Representative
from apps.representatives.serializers import RepresentativeSerializer


class RepresentativeViewSet(mixins.ListModelMixin, mixins.RetrieveModelMixin, viewsets.GenericViewSet):
    queryset = Representative.objects.select_related("constituency__district__state")
    serializer_class = RepresentativeSerializer
    permission_classes = [AllowAny]
    filterset_fields = ("constituency", "role", "is_active")
    search_fields = ("name", "party", "constituency__name")
