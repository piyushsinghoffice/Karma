import pytest
from django.urls import reverse
from rest_framework import status


@pytest.mark.django_db
def test_suspended_user_cannot_comment_vote_verify_resolve_or_reopen(auth_client, user, issue, image_file):
    user.is_suspended = True
    user.save(update_fields=["is_suspended"])
    issue.status = "resolved"
    issue.save(update_fields=["status"])

    comment_response = auth_client.post(
        reverse("comment-list"),
        data={"issue": issue.id, "body": "Still blocked."},
    )
    vote_response = auth_client.post(
        reverse("vote-list"),
        data={"issue": issue.id},
    )
    verification_response = auth_client.post(
        reverse("verification-list"),
        data={"issue": issue.id, "decision": "confirm", "note": "Seen on site."},
    )
    resolve_response = auth_client.post(
        reverse("issue-resolve", args=[issue.id]),
        data={"note": "Repaired.", "images": [image_file]},
        format="multipart",
    )
    reopen_response = auth_client.post(
        reverse("issue-reopen", args=[issue.id]),
        data={"reason": "Problem came back."},
    )

    assert comment_response.status_code == status.HTTP_403_FORBIDDEN
    assert vote_response.status_code == status.HTTP_403_FORBIDDEN
    assert verification_response.status_code == status.HTTP_403_FORBIDDEN
    assert resolve_response.status_code == status.HTTP_403_FORBIDDEN
    assert reopen_response.status_code == status.HTTP_403_FORBIDDEN
