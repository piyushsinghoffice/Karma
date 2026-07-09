from __future__ import annotations

from collections.abc import Iterable

from apps.notifications.constants import NotificationType
from apps.notifications.models import Notification


def create_notification(*, user, type: str, title: str, body: str, link: str = "", metadata: dict | None = None):
    return Notification.objects.create(
        user=user,
        type=type,
        title=title,
        body=body,
        link=link,
        metadata=metadata or {},
    )


def fanout_issue_followers(*, recipients: Iterable, actor, type: str, title: str, body: str, issue_id: int):
    notifications = []
    seen_user_ids: set[int] = set()
    for recipient in recipients:
        if not recipient or recipient.id == actor.id or recipient.id in seen_user_ids:
            continue
        seen_user_ids.add(recipient.id)
        notifications.append(
            Notification(
                user=recipient,
                type=type,
                title=title,
                body=body,
                link=f"/issues/{issue_id}",
                metadata={"issue_id": issue_id},
            )
        )
    if notifications:
        Notification.objects.bulk_create(notifications)


def notification_recipients_for_issue(issue):
    commenters = [comment.author for comment in issue.comments.select_related("author").all()]
    verifiers = [verification.verifier for verification in issue.verifications.select_related("verifier").all()]
    voters = [vote.user for vote in issue.votes.select_related("user").all()]
    return [issue.reporter, *commenters, *verifiers, *voters]
