from rest_framework import mixins, viewsets
from rest_framework.permissions import AllowAny

from apps.constituencies.models import Constituency, District, State, Ward
from apps.constituencies.serializers import (
    ConstituencySerializer,
    DistrictSerializer,
    StateSerializer,
    WardSerializer,
)


class StateViewSet(mixins.ListModelMixin, mixins.RetrieveModelMixin, viewsets.GenericViewSet):
    queryset = State.objects.all()
    serializer_class = StateSerializer
    permission_classes = [AllowAny]


class DistrictViewSet(mixins.ListModelMixin, mixins.RetrieveModelMixin, viewsets.GenericViewSet):
    queryset = District.objects.select_related("state")
    serializer_class = DistrictSerializer
    permission_classes = [AllowAny]
    filterset_fields = ("state",)


class ConstituencyViewSet(mixins.ListModelMixin, mixins.RetrieveModelMixin, viewsets.GenericViewSet):
    queryset = Constituency.objects.select_related("district__state")
    serializer_class = ConstituencySerializer
    permission_classes = [AllowAny]
    filterset_fields = ("district",)


class WardViewSet(mixins.ListModelMixin, mixins.RetrieveModelMixin, viewsets.GenericViewSet):
    queryset = Ward.objects.select_related("constituency__district__state")
    serializer_class = WardSerializer
    permission_classes = [AllowAny]
    filterset_fields = ("constituency",)
