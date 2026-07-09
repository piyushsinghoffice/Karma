import pytest
from django.urls import reverse
from rest_framework import status

from apps.comments.models import Comment
from apps.issues.models import IssueEvent


@pytest.mark.django_db
def test_authenticated_user_can_add_comment(auth_client, issue):
    response = auth_client.post(
        reverse("comment-list"),
        data={"issue": issue.id, "body": "I saw this too during the morning commute."},
    )

    assert response.status_code == status.HTTP_201_CREATED
    comment = Comment.objects.get()
    assert comment.issue == issue
    assert IssueEvent.objects.filter(issue=issue, event_type="comment_added").exists()


@pytest.mark.django_db
def test_public_can_list_comments(client, issue, user):
    Comment.objects.create(issue=issue, author=user, body="Needs urgent attention.")

    response = client.get(reverse("comment-list"), data={"issue": issue.id})

    assert response.status_code == status.HTTP_200_OK
    assert response.json()["count"] == 1

