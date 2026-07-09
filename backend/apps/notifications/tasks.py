from __future__ import annotations

import os

import dramatiq

from apps.accounts.models import User
from apps.notifications.services import fanout_issue_followers


@dramatiq.actor
def fanout_issue_followers_actor(
    *,
    recipient_ids: list[int],
    actor_id: int,
    type: str,
    title: str,
    body: str,
    issue_id: int,
) -> None:
    recipients = list(User.objects.filter(id__in=recipient_ids))
    actor = User.objects.get(pk=actor_id)
    fanout_issue_followers(
        recipients=recipients,
        actor=actor,
        type=type,
        title=title,
        body=body,
        issue_id=issue_id,
    )


def enqueue_issue_fanout(*, recipients, actor, type: str, title: str, body: str, issue_id: int) -> None:
    recipient_ids = [recipient.id for recipient in recipients if recipient]
    if os.getenv("KARMA_TASKS_INLINE", "true").lower() == "true":
        fanout_issue_followers(
            recipients=recipients,
            actor=actor,
            type=type,
            title=title,
            body=body,
            issue_id=issue_id,
        )
        return
    fanout_issue_followers_actor.send(
        recipient_ids=recipient_ids,
        actor_id=actor.id,
        type=type,
        title=title,
        body=body,
        issue_id=issue_id,
    )
