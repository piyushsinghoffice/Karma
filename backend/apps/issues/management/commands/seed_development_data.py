from __future__ import annotations

from dataclasses import dataclass
from datetime import timedelta
from decimal import Decimal
from io import BytesIO

from django.contrib.auth import get_user_model
from django.core.files.base import ContentFile
from django.core.management import call_command
from django.core.management.base import BaseCommand
from django.utils import timezone
from PIL import Image, ImageDraw

from apps.accounts.models import UserRole
from apps.analytics.services import refresh_analytics
from apps.comments.models import Comment
from apps.constituencies.models import Constituency, District, State, Ward
from apps.issues.constants import IssueEventType, IssueSeverity, IssueStatus
from apps.issues.models import Issue, IssueEvent, IssueImage, IssueResolution, IssueResolutionImage
from apps.notifications.constants import NotificationType
from apps.notifications.models import Notification
from apps.reputation.constants import ReputationEventType
from apps.verification.models import IssueVerification
from apps.votes.models import IssueVote
from services.reputation_engine import record_reputation_event, seed_default_badges, seed_default_trust_levels

DEV_EMAIL_DOMAIN = "dev.karma.local"
DEFAULT_PASSWORD = "devpass123"


@dataclass(frozen=True)
class IssueSeed:
    title: str
    category: str
    severity: str
    status: str
    latitude: float
    longitude: float
    address: str
    description: str
    confidence: str
    reporter_key: str
    hours_ago: int


class Command(BaseCommand):
    help = "Seed development-only civic data, media, and user accounts for local app testing."

    def add_arguments(self, parser):
        parser.add_argument("--tag", default="local", help="Tag to isolate the seeded dataset.")
        parser.add_argument(
            "--clear",
            action="store_true",
            help="Remove any existing dataset for the same tag before seeding.",
        )

    def handle(self, *args, **options):
        tag = options["tag"].strip() or "local"
        if options["clear"]:
            call_command("clear_development_data", tag=tag)

        seed_default_trust_levels()
        seed_default_badges()
        call_command("seed_example_civic_data")

        geography = self._load_geography()
        users = self._seed_users(tag)
        issues = self._seed_issues(tag, users, geography)
        self._seed_notifications(tag, users, issues)
        refresh_analytics()

        self.stdout.write(self.style.SUCCESS(f"Seeded development dataset '{tag}'"))
        self.stdout.write(f"Citizen login: dev-citizen+{tag}@{DEV_EMAIL_DOMAIN} / {DEFAULT_PASSWORD}")
        self.stdout.write(f"Trusted login: dev-trusted+{tag}@{DEV_EMAIL_DOMAIN} / {DEFAULT_PASSWORD}")
        self.stdout.write(f"Moderator login: dev-moderator+{tag}@{DEV_EMAIL_DOMAIN} / {DEFAULT_PASSWORD}")
        self.stdout.write("Remove it later with: python manage.py clear_development_data --tag %s" % tag)

    def _load_geography(self):
        constituency = Constituency.objects.select_related("district__state").get(code="ND-01")
        ward = Ward.objects.get(constituency=constituency, number="42")
        return {
            "state": constituency.district.state,
            "district": constituency.district,
            "constituency": constituency,
            "ward": ward,
        }

    def _seed_users(self, tag: str):
        User = get_user_model()
        users = {
            "citizen": User.objects.get_or_create(
                email=f"dev-citizen+{tag}@{DEV_EMAIL_DOMAIN}",
                defaults={"full_name": f"Dev Citizen {tag.title()}", "civic_karma": 145},
            )[0],
            "trusted": User.objects.get_or_create(
                email=f"dev-trusted+{tag}@{DEV_EMAIL_DOMAIN}",
                defaults={
                    "full_name": f"Trusted Volunteer {tag.title()}",
                    "civic_karma": 220,
                    "role": UserRole.TRUSTED_CITIZEN,
                },
            )[0],
            "moderator": User.objects.get_or_create(
                email=f"dev-moderator+{tag}@{DEV_EMAIL_DOMAIN}",
                defaults={
                    "full_name": f"Moderator {tag.title()}",
                    "civic_karma": 540,
                    "role": UserRole.MODERATOR,
                    "is_staff": True,
                },
            )[0],
            "neighbor": User.objects.get_or_create(
                email=f"dev-neighbor+{tag}@{DEV_EMAIL_DOMAIN}",
                defaults={"full_name": f"Nearby Resident {tag.title()}", "civic_karma": 130},
            )[0],
        }

        for user in users.values():
            user.set_password(DEFAULT_PASSWORD)
            user.save(update_fields=["password", "updated_at"])

        return users

    def _seed_issues(self, tag: str, users, geography):
        issue_specs = [
            IssueSeed(
                title=f"[DEV:{tag}] Pothole outside Barakhamba Metro",
                category="pothole",
                severity=IssueSeverity.HIGH,
                status=IssueStatus.OPEN,
                latitude=28.6294,
                longitude=77.2245,
                address="Barakhamba Road, Connaught Place, New Delhi",
                description="A deep pothole is forcing two-wheelers into the faster traffic lane during evening rush.",
                confidence="82.50",
                reporter_key="citizen",
                hours_ago=36,
            ),
            IssueSeed(
                title=f"[DEV:{tag}] Garbage piling near Central Park",
                category="garbage",
                severity=IssueSeverity.MEDIUM,
                status=IssueStatus.VERIFIED,
                latitude=28.6328,
                longitude=77.2197,
                address="Outer Circle, Connaught Place, New Delhi",
                description="Overflowing bins and loose garbage have started spilling onto the pedestrian path.",
                confidence="88.00",
                reporter_key="neighbor",
                hours_ago=30,
            ),
            IssueSeed(
                title=f"[DEV:{tag}] Streetlight outage at Janpath crossing",
                category="broken_streetlight",
                severity=IssueSeverity.HIGH,
                status=IssueStatus.IN_PROGRESS,
                latitude=28.6251,
                longitude=77.2211,
                address="Janpath Crossing, New Delhi",
                description="The full corner goes dark after sunset and pedestrians are using phone torches to cross.",
                confidence="90.00",
                reporter_key="citizen",
                hours_ago=26,
            ),
            IssueSeed(
                title=f"[DEV:{tag}] Water leakage beside Bengali Market",
                category="water_leakage",
                severity=IssueSeverity.MEDIUM,
                status=IssueStatus.RESOLVED,
                latitude=28.629,
                longitude=77.2328,
                address="Bengali Market service lane, New Delhi",
                description="A continuous roadside leak is flooding the curb and wasting potable water.",
                confidence="86.25",
                reporter_key="trusted",
                hours_ago=72,
            ),
            IssueSeed(
                title=f"[DEV:{tag}] Drainage overflow behind Mandi House",
                category="drainage",
                severity=IssueSeverity.CRITICAL,
                status=IssueStatus.REOPENED,
                latitude=28.6259,
                longitude=77.2342,
                address="Copernicus Marg back lane, New Delhi",
                description="The drain was cleared once but foul water is still pooling after rainfall.",
                confidence="79.75",
                reporter_key="neighbor",
                hours_ago=54,
            ),
            IssueSeed(
                title=f"[DEV:{tag}] Illegal dumping on Tilak Marg verge",
                category="illegal_dumping",
                severity=IssueSeverity.HIGH,
                status=IssueStatus.CLOSED,
                latitude=28.6215,
                longitude=77.2395,
                address="Tilak Marg roadside verge, New Delhi",
                description="Construction debris was dumped overnight and blocked a segment of the footpath.",
                confidence="92.10",
                reporter_key="trusted",
                hours_ago=96,
            ),
        ]

        issues = []
        for index, spec in enumerate(issue_specs, start=1):
            issue = Issue.objects.create(
                reporter=users[spec.reporter_key],
                title=spec.title,
                description=spec.description,
                category=spec.category,
                severity=spec.severity,
                status=spec.status,
                latitude=spec.latitude,
                longitude=spec.longitude,
                location=f"POINT({spec.longitude} {spec.latitude})",
                address=spec.address,
                community_confidence=Decimal(spec.confidence),
                state=geography["state"],
                district=geography["district"],
                constituency=geography["constituency"],
                ward=geography["ward"],
            )

            created_at = timezone.now() - timedelta(hours=spec.hours_ago)
            updated_at = created_at + timedelta(hours=min(spec.hours_ago // 4, 24))
            Issue.objects.filter(pk=issue.pk).update(created_at=created_at, updated_at=updated_at)
            issue.refresh_from_db()

            self._attach_before_images(issue, tag, index)
            self._attach_activity(issue, tag, users, created_at, index)
            self._attach_status_story(issue, tag, users, created_at, index)
            issues.append(issue)

            record_reputation_event(
                user=issue.reporter,
                actor=issue.reporter,
                event_type=ReputationEventType.ISSUE_REPORTED,
                delta=8,
                metadata={"issue_id": issue.id, "seed_tag": tag},
            )

        for user_key in ("trusted", "neighbor"):
            record_reputation_event(
                user=users[user_key],
                actor=users["citizen"],
                event_type=ReputationEventType.MANUAL_ADJUSTMENT,
                delta=5,
                metadata={"seed_tag": tag, "reason": "development_seed"},
            )

        return issues

    def _attach_before_images(self, issue: Issue, tag: str, index: int):
        for image_number in range(1, 3):
            image = IssueImage(issue=issue)
            image.image.save(
                f"dev-seed/{tag}/issue-{issue.id}-before-{image_number}.jpg",
                _generate_demo_image(
                    title=issue.category.replace("_", " ").title(),
                    subtitle=f"Before photo {image_number}",
                    color_seed=index + image_number,
                ),
                save=True,
            )

    def _attach_activity(self, issue: Issue, tag: str, users, created_at, index: int):
        comments = [
            (users["neighbor"], "Visible from the bus stop too. Needs attention before the weekend market."),
            (users["trusted"], "Shared with the local volunteer group for on-ground verification."),
        ]
        for offset, (author, body) in enumerate(comments, start=1):
            comment = Comment.objects.create(issue=issue, author=author, body=body)
            timestamp = created_at + timedelta(hours=offset)
            Comment.objects.filter(pk=comment.pk).update(created_at=timestamp)
            IssueEvent.objects.create(
                issue=issue,
                actor=author,
                event_type=IssueEventType.COMMENT_ADDED,
                to_status=issue.status,
                payload={"comment_id": comment.id, "seed_tag": tag},
            )
            record_reputation_event(
                user=author,
                actor=author,
                event_type=ReputationEventType.COMMENT_CONTRIBUTED,
                delta=2,
                metadata={"issue_id": issue.id, "seed_tag": tag},
            )

        for offset, voter in enumerate((users["citizen"], users["trusted"], users["neighbor"]), start=1):
            IssueVote.objects.get_or_create(issue=issue, user=voter)
            IssueEvent.objects.create(
                issue=issue,
                actor=voter,
                event_type=IssueEventType.ISSUE_UPVOTED,
                to_status=issue.status,
                payload={"seed_tag": tag},
            )
            if offset == 1:
                record_reputation_event(
                    user=voter,
                    actor=voter,
                    event_type=ReputationEventType.ISSUE_UPVOTED,
                    delta=1,
                    metadata={"issue_id": issue.id, "seed_tag": tag},
                )

        verifier = users["trusted"] if index % 2 else users["neighbor"]
        verification = IssueVerification.objects.create(
            issue=issue,
            verifier=verifier,
            decision="confirm",
            note="Verified on site during the development seed walkthrough.",
        )
        IssueVerification.objects.filter(pk=verification.pk).update(created_at=created_at + timedelta(hours=3))
        IssueEvent.objects.create(
            issue=issue,
            actor=verifier,
            event_type=IssueEventType.ISSUE_VERIFIED,
            from_status=IssueStatus.OPEN,
            to_status=IssueStatus.VERIFIED,
            payload={"verification_id": verification.id, "seed_tag": tag},
        )
        record_reputation_event(
            user=verifier,
            actor=verifier,
            event_type=ReputationEventType.ISSUE_VERIFIED,
            delta=4,
            metadata={"issue_id": issue.id, "seed_tag": tag},
        )

    def _attach_status_story(self, issue: Issue, tag: str, users, created_at, index: int):
        IssueEvent.objects.create(
            issue=issue,
            actor=issue.reporter,
            event_type=IssueEventType.ISSUE_CREATED,
            to_status=IssueStatus.OPEN,
            payload={"seed_tag": tag, "severity": issue.severity},
        )

        if issue.status == IssueStatus.VERIFIED:
            return

        if issue.status in {IssueStatus.IN_PROGRESS, IssueStatus.RESOLVED, IssueStatus.REOPENED, IssueStatus.CLOSED}:
            IssueEvent.objects.create(
                issue=issue,
                actor=users["moderator"],
                event_type=IssueEventType.ISSUE_STATUS_CHANGED,
                from_status=IssueStatus.VERIFIED,
                to_status=IssueStatus.IN_PROGRESS,
                payload={"seed_tag": tag, "reason": "Work order raised"},
            )

        if issue.status in {IssueStatus.RESOLVED, IssueStatus.REOPENED, IssueStatus.CLOSED}:
            resolution = IssueResolution.objects.create(
                issue=issue,
                resolver=users["moderator"],
                note="Repair team completed the primary fix and uploaded after evidence.",
                verification_confidence=Decimal("84.00"),
            )
            IssueResolution.objects.filter(pk=resolution.pk).update(created_at=created_at + timedelta(hours=8))
            after_image = IssueResolutionImage(resolution=resolution)
            after_image.image.save(
                f"dev-seed/{tag}/issue-{issue.id}-after-1.jpg",
                _generate_demo_image(
                    title=issue.category.replace("_", " ").title(),
                    subtitle="After repair",
                    color_seed=index + 10,
                ),
                save=True,
            )
            IssueEvent.objects.create(
                issue=issue,
                actor=users["moderator"],
                event_type=IssueEventType.ISSUE_RESOLVED,
                from_status=IssueStatus.IN_PROGRESS,
                to_status=IssueStatus.RESOLVED,
                payload={"resolution_id": resolution.id, "seed_tag": tag},
            )

        if issue.status == IssueStatus.REOPENED:
            IssueEvent.objects.create(
                issue=issue,
                actor=users["neighbor"],
                event_type=IssueEventType.ISSUE_REOPENED,
                from_status=IssueStatus.RESOLVED,
                to_status=IssueStatus.REOPENED,
                payload={"reason": "Water returned after the rain.", "seed_tag": tag},
            )

        if issue.status == IssueStatus.CLOSED:
            IssueEvent.objects.create(
                issue=issue,
                actor=users["moderator"],
                event_type=IssueEventType.ISSUE_STATUS_CHANGED,
                from_status=IssueStatus.RESOLVED,
                to_status=IssueStatus.CLOSED,
                payload={"seed_tag": tag, "reason": "Closure confirmed"},
            )

    def _seed_notifications(self, tag: str, users, issues):
        notifications = [
            Notification(
                user=users["citizen"],
                type=NotificationType.VERIFICATION,
                title=f"[DEV:{tag}] Community verification added",
                body="A trusted citizen confirmed the Janpath streetlight issue.",
                link=f"/issues/{issues[2].id}",
                metadata={"issue_id": issues[2].id, "seed_tag": tag},
            ),
            Notification(
                user=users["citizen"],
                type=NotificationType.ISSUE_STATUS,
                title=f"[DEV:{tag}] Issue moved to in progress",
                body="Repair work has started for one of your reported issues.",
                link=f"/issues/{issues[2].id}",
                metadata={"issue_id": issues[2].id, "seed_tag": tag},
            ),
            Notification(
                user=users["trusted"],
                type=NotificationType.COMMENT,
                title=f"[DEV:{tag}] New public comment",
                body="Another resident added context to the drainage overflow report.",
                link=f"/issues/{issues[4].id}",
                metadata={"issue_id": issues[4].id, "seed_tag": tag},
            ),
        ]
        Notification.objects.bulk_create(notifications)


def _generate_demo_image(*, title: str, subtitle: str, color_seed: int) -> ContentFile:
    palette = [
        ("#0f766e", "#f0fdfa"),
        ("#b45309", "#fffbeb"),
        ("#1d4ed8", "#eff6ff"),
        ("#be123c", "#fff1f2"),
        ("#374151", "#f9fafb"),
    ]
    background, panel = palette[color_seed % len(palette)]
    image = Image.new("RGB", (1280, 960), background)
    draw = ImageDraw.Draw(image)
    draw.rounded_rectangle((80, 80, 1200, 880), radius=40, fill=panel)
    draw.rounded_rectangle((120, 120, 1160, 260), radius=28, fill=background)
    draw.text((160, 170), title, fill="white")
    draw.text((160, 320), subtitle, fill="#111827")
    draw.text((160, 420), "Karma development fixture media", fill="#374151")
    draw.text((160, 500), "Delete with clear_development_data", fill="#6b7280")

    buffer = BytesIO()
    image.save(buffer, format="JPEG", quality=88)
    return ContentFile(buffer.getvalue())
