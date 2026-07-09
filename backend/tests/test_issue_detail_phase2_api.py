import pytest
from django.urls import reverse
from rest_framework import status

from apps.comments.models import Comment
from apps.verification.models import IssueVerification
from apps.votes.models import IssueVote


@pytest.mark.django_db
def test_issue_detail_exposes_phase_two_aggregates(client, issue, user):
    Comment.objects.create(issue=issue, author=user, body="Already reported to the ward office.")
    IssueVote.objects.create(issue=issue, user=user)
    IssueVerification.objects.create(issue=issue, verifier=user, decision="confirm", note="Confirmed on street.")

    response = client.get(reverse("issue-detail", args=[issue.id]))

    assert response.status_code == status.HTTP_200_OK
    payload = response.json()
    assert payload["comment_count"] == 1
    assert payload["upvote_count"] == 1
    assert payload["verification_count"] == 1
    assert len(payload["comments"]) == 1
    assert len(payload["verifications"]) == 1


@pytest.mark.django_db
def test_issue_detail_exposes_geography_identifiers(client, issue, civic_geography):
    issue.state = civic_geography["state"]
    issue.district = civic_geography["district"]
    issue.constituency = civic_geography["constituency"]
    issue.ward = civic_geography["ward"]
    issue.save(update_fields=["state", "district", "constituency", "ward"])

    response = client.get(reverse("issue-detail", args=[issue.id]))

    assert response.status_code == status.HTTP_200_OK
    payload = response.json()
    assert payload["state_id"] == civic_geography["state"].id
    assert payload["district_id"] == civic_geography["district"].id
    assert payload["constituency_id"] == civic_geography["constituency"].id
    assert payload["ward_id"] == civic_geography["ward"].id
    assert payload["constituency_name"] == civic_geography["constituency"].name
