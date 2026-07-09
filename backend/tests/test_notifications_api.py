import pytest
from django.urls import reverse
from rest_framework import status

from apps.notifications.models import Notification


@pytest.mark.django_db
def test_comment_creates_notification_for_reporter(auth_client, second_user, issue):
    issue.reporter = second_user
    issue.save(update_fields=["reporter"])
    response = auth_client.post(reverse("comment-list"), data={"issue": issue.id, "body": "Tracking this now."})

    assert response.status_code == status.HTTP_201_CREATED
    assert Notification.objects.filter(user=issue.reporter, type="comment").exists()


@pytest.mark.django_db
def test_authenticated_user_can_list_notifications(auth_client, user):
    Notification.objects.create(user=user, type="issue_status", title="Issue updated", body="Status changed.")

    response = auth_client.get(reverse("notification-list"))

    assert response.status_code == status.HTTP_200_OK
    assert response.json()["count"] == 1
