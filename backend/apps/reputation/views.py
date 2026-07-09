from rest_framework.generics import RetrieveAPIView
from rest_framework.permissions import AllowAny

from apps.accounts.models import User
from apps.reputation.serializers import ReputationProfileSerializer


class ReputationProfileView(RetrieveAPIView):
    permission_classes = [AllowAny]
    serializer_class = ReputationProfileSerializer
    lookup_url_kwarg = "user_id"

    def get_object(self):
        user = User.objects.prefetch_related("badges__badge", "reputation_events").get(pk=self.kwargs["user_id"])
        return {
            "user": user,
            "badges": user.badges.all(),
            "recent_events": user.reputation_events.select_related("actor").order_by("-created_at")[:20],
        }
