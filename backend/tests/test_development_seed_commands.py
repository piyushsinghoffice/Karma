from __future__ import annotations

from pathlib import Path

import pytest
from django.core.management import call_command
from django.test import override_settings

from apps.accounts.models import User
from apps.analytics.models import AnalyticsSnapshot
from apps.issues.models import Issue, IssueImage, IssueResolutionImage
from apps.notifications.models import Notification


@pytest.mark.django_db
@override_settings(MEDIA_ROOT="/tmp/karma-dev-seed-tests")
def test_seed_and_clear_development_data():
    tag = "testseed"

    call_command("seed_development_data", tag=tag, clear=True)

    assert User.objects.filter(email=f"dev-citizen+{tag}@dev.karma.local").exists()
    assert Issue.objects.filter(title__startswith=f"[DEV:{tag}]").count() == 6
    assert IssueImage.objects.filter(issue__title__startswith=f"[DEV:{tag}]").exists()
    assert IssueResolutionImage.objects.filter(resolution__issue__title__startswith=f"[DEV:{tag}]").exists()
    assert Notification.objects.filter(metadata__seed_tag=tag).count() == 3
    assert AnalyticsSnapshot.objects.filter(snapshot_key="global").exists()

    call_command("clear_development_data", tag=tag)

    assert not User.objects.filter(email=f"dev-citizen+{tag}@dev.karma.local").exists()
    assert not Issue.objects.filter(title__startswith=f"[DEV:{tag}]").exists()
    assert not Notification.objects.filter(metadata__seed_tag=tag).exists()
