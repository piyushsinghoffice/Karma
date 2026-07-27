import os

import dramatiq
from dramatiq.brokers.redis import RedisBroker

redis_url = os.getenv("REDIS_URL", "redis://localhost:6379/0")
dramatiq.set_broker(RedisBroker(url=redis_url))

import apps.analytics.tasks  # noqa: E402,F401
import apps.issues.tasks  # noqa: E402,F401
import apps.notifications.tasks  # noqa: E402,F401
