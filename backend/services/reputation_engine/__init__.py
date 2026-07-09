from __future__ import annotations

from django.db import transaction

from apps.accounts.models import User, UserRole
from apps.reputation.constants import ReputationEventType
from apps.reputation.models import Badge, ReputationEvent, TrustLevel, UserBadge


@transaction.atomic
def record_reputation_event(
    *,
    user: User,
    event_type: str,
    delta: int,
    actor: User | None = None,
    metadata: dict | None = None,
) -> ReputationEvent:
    user.civic_karma = max(0, user.civic_karma + delta)
    user.role = _resolve_role_for_karma(user.civic_karma, current_role=user.role)
    user.save(update_fields=["civic_karma", "role", "updated_at"])
    event = ReputationEvent.objects.create(
        user=user,
        actor=actor,
        event_type=event_type,
        delta=delta,
        resulting_karma=user.civic_karma,
        metadata=metadata or {},
    )
    _award_badges(user=user)
    return event


def seed_default_trust_levels() -> None:
    defaults = [
        ("citizen", "Citizen", 0, "Default civic participant."),
        ("trusted_citizen", "Trusted Citizen", 180, "Consistently accurate civic contributor."),
        ("moderator", "Moderator", 500, "Reserved for moderation staff."),
    ]
    for key, label, minimum_karma, description in defaults:
        TrustLevel.objects.get_or_create(
            key=key,
            defaults={
                "label": label,
                "minimum_karma": minimum_karma,
                "description": description,
            },
        )


def seed_default_badges() -> None:
    defaults = [
        ("first_report", "First Report", "Submitted the first civic issue."),
        ("community_verifier", "Community Verifier", "Confirmed at least three civic issues."),
        ("trusted_voice", "Trusted Voice", "Reached trusted citizen karma threshold."),
        ("civic_guardian", "Civic Guardian", "Contributed ten or more reputation events."),
    ]
    for key, label, description in defaults:
        Badge.objects.get_or_create(
            key=key,
            defaults={"label": label, "description": description},
        )


def _resolve_role_for_karma(karma: int, *, current_role: str) -> str:
    if current_role in {UserRole.MODERATOR, UserRole.ADMIN}:
        return current_role
    if karma >= 180:
        return UserRole.TRUSTED_CITIZEN
    return UserRole.CITIZEN


def _award_badges(*, user: User) -> None:
    badges_to_award: list[str] = []
    if user.reported_issues.count() >= 1:
        badges_to_award.append("first_report")
    if user.issue_verifications.filter(decision="confirm").count() >= 3:
        badges_to_award.append("community_verifier")
    if user.civic_karma >= 180:
        badges_to_award.append("trusted_voice")
    if user.reputation_events.count() >= 10:
        badges_to_award.append("civic_guardian")

    if not badges_to_award:
        return

    badges = Badge.objects.filter(key__in=badges_to_award)
    for badge in badges:
        UserBadge.objects.get_or_create(user=user, badge=badge)
