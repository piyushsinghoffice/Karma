import pytest
from django.urls import reverse
from rest_framework import status

from apps.issues.models import IssueEvent
from apps.votes.models import IssueVote


@pytest.mark.django_db
def test_authenticated_user_can_upvote_issue(auth_client, issue):
    response = auth_client.post(reverse("vote-list"), data={"issue": issue.id})

    assert response.status_code == status.HTTP_201_CREATED
    assert IssueVote.objects.filter(issue=issue).count() == 1
    assert IssueEvent.objects.filter(issue=issue, event_type="issue_upvoted").exists()


@pytest.mark.django_db
def test_duplicate_upvote_returns_existing_vote(auth_client, issue):
    first = auth_client.post(reverse("vote-list"), data={"issue": issue.id})
    second = auth_client.post(reverse("vote-list"), data={"issue": issue.id})

    assert first.status_code == status.HTTP_201_CREATED
    assert second.status_code == status.HTTP_200_OK
    assert IssueVote.objects.filter(issue=issue).count() == 1

