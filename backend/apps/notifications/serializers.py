from rest_framework import serializers

from apps.notifications.models import Notification


class NotificationSerializer(serializers.ModelSerializer):
    is_read = serializers.SerializerMethodField()

    class Meta:
        model = Notification
        fields = ("id", "type", "title", "body", "link", "metadata", "is_read", "created_at", "read_at")

    def get_is_read(self, obj):
        return obj.read_at is not None
