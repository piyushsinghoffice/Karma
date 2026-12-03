from __future__ import annotations

from decimal import Decimal

from django.contrib.gis.geos import Point
from django.db import transaction

from apps.issues.constants import IssueEventType, IssueSeverity, IssueStatus
from apps.issues.models import Issue, IssueEvent, IssueImage
from apps.issues.tasks import enqueue_image_privacy_scrub
from apps.reputation.constants import ReputationEventType
from apps.analytics.tasks import enqueue_analytics_refresh
from services.geospatial.utils import resolve_administrative_area
from services.reputation_engine import record_reputation_event
from services.ai_client.rules import classify_issue, detect_duplicate_issue


def calculate_community_confidence(*, reporter_karma: int, image_count: int, duplicate_score: float) -> Decimal:
    base = min(60, reporter_karma * 0.4)
    evidence = min(25, image_count * 12.5)
    uniqueness = max(0, 15 - (duplicate_score * 15))
    return Decimal(str(round(base + evidence + uniqueness, 2)))


@transaction.atomic
def create_issue(
    *,
    reporter,
    title: str,
    description: str,
    category: str,
    severity: str | None = None,
    latitude: float,
    longitude: float,
    address: str,
    images,
) -> Issue:
    inferred = classify_issue(title=title, description=description, category=category)
    resolved_severity = severity or inferred["severity"] or IssueSeverity.MEDIUM
    duplicate_score, duplicate_of = detect_duplicate_issue(latitude=latitude, longitude=longitude, category=category)
    area = resolve_administrative_area(latitude=latitude, longitude=longitude)
    issue = Issue.objects.create(
        reporter=reporter,
        title=title,
        description=description,
        category=category,
        severity=resolved_severity,
        location=Point(longitude, latitude, srid=4326),
        latitude=latitude,
        longitude=longitude,
        address=address,
        status=IssueStatus.OPEN,
        state=area["state"],
        district=area["district"],
        constituency=area["constituency"],
        ward=area["ward"],
        duplicate_of=duplicate_of,
    )
    for image in images:
        image_record = IssueImage.objects.create(issue=issue, image=image)
        transaction.on_commit(
            lambda image_record=image_record: enqueue_image_privacy_scrub(image_record)
        )
    issue.community_confidence = calculate_community_confidence(
        reporter_karma=reporter.civic_karma,
        image_count=len(images),
        duplicate_score=duplicate_score,
    )
    issue.save(update_fields=["community_confidence"])
    IssueEvent.objects.create(
        issue=issue,
        actor=reporter,
        event_type=IssueEventType.ISSUE_CREATED,
        to_status=IssueStatus.OPEN,
        payload={
            "category": issue.category,
            "severity": issue.severity,
            "duplicate_score": duplicate_score,
            "classification_source": inferred["source"],
        },
    )
    record_reputation_event(
        user=reporter,
        actor=reporter,
        event_type=ReputationEventType.ISSUE_REPORTED,
        delta=10,
        metadata={"issue_id": issue.id, "category": issue.category},
    )
    enqueue_analytics_refresh()
    return issue
