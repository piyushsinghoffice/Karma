from __future__ import annotations

from django.contrib.auth import get_user_model
from django.core.management.base import BaseCommand

from apps.comments.models import Comment
from apps.issues.models import Issue, IssueImage, IssueResolution, IssueResolutionImage
from apps.notifications.models import Notification
from apps.reputation.models import ReputationEvent, UserBadge
from apps.verification.models import IssueVerification
from apps.votes.models import IssueVote

DEV_EMAIL_DOMAIN = "dev.karma.local"


class Command(BaseCommand):
    help = "Remove a tagged development dataset created by seed_development_data."

    def add_arguments(self, parser):
        parser.add_argument("--tag", default="local", help="Tag for the dataset to remove.")

    def handle(self, *args, **options):
        tag = options["tag"].strip() or "local"
        title_prefix = f"[DEV:{tag}]"

        issue_queryset = Issue.objects.filter(title__startswith=title_prefix)
        issue_ids = list(issue_queryset.values_list("id", flat=True))

        self._delete_media_files(IssueImage.objects.filter(issue_id__in=issue_ids))
        self._delete_media_files(IssueResolutionImage.objects.filter(resolution__issue_id__in=issue_ids))

        Notification.objects.filter(metadata__seed_tag=tag).delete()
        Comment.objects.filter(issue_id__in=issue_ids).delete()
        IssueVerification.objects.filter(issue_id__in=issue_ids).delete()
        IssueVote.objects.filter(issue_id__in=issue_ids).delete()
        IssueResolution.objects.filter(issue_id__in=issue_ids).delete()
        issue_queryset.delete()

        User = get_user_model()
        users = User.objects.filter(email__endswith=f"+{tag}@{DEV_EMAIL_DOMAIN}")
        user_ids = list(users.values_list("id", flat=True))
        UserBadge.objects.filter(user_id__in=user_ids).delete()
        ReputationEvent.objects.filter(user_id__in=user_ids).delete()
        Notification.objects.filter(user_id__in=user_ids).delete()
        users.delete()

        self.stdout.write(self.style.SUCCESS(f"Removed development dataset '{tag}'"))

    def _delete_media_files(self, queryset):
        for instance in queryset.iterator():
            if instance.image:
                instance.image.delete(save=False)
        queryset.delete()
