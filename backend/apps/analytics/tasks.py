from __future__ import annotations

import os

import dramatiq

from apps.analytics.services import refresh_analytics


@dramatiq.actor
def refresh_analytics_actor() -> None:
    refresh_analytics()


def enqueue_analytics_refresh() -> None:
    if os.getenv("KARMA_TASKS_INLINE", "true").lower() == "true":
        refresh_analytics()
        return
    refresh_analytics_actor.send()
