from __future__ import annotations

from collections import Counter
from decimal import Decimal

from django.db.models import Avg, Count, ExpressionWrapper, F, fields

from apps.analytics.models import AnalyticsSnapshot, ConstituencyAnalytics, RepresentativeAnalytics
from apps.constituencies.models import Constituency
from apps.issues.constants import IssueStatus
from apps.issues.models import Issue
from apps.representatives.models import Representative


def refresh_analytics() -> None:
    _refresh_global_snapshot()
    _refresh_constituency_analytics()
    _refresh_representative_analytics()


def _refresh_global_snapshot() -> None:
    issues = Issue.objects.all()
    total_issues = issues.count()
    open_issues = issues.exclude(status__in=[IssueStatus.CLOSED, IssueStatus.RESOLVED]).count()
    resolved_issues = issues.filter(status__in=[IssueStatus.RESOLVED, IssueStatus.CLOSED]).count()
    resolution_rate = _percentage(resolved_issues, total_issues)
    average_resolution_hours = _average_resolution_hours(issues)
    categories = Counter(issues.values_list("category", flat=True))
    top_categories = [{"category": key, "count": count} for key, count in categories.most_common(5)]
    AnalyticsSnapshot.objects.update_or_create(
        snapshot_key="global",
        defaults={
            "total_issues": total_issues,
            "open_issues": open_issues,
            "resolved_issues": resolved_issues,
            "resolution_rate": resolution_rate,
            "average_resolution_hours": average_resolution_hours,
            "top_categories": top_categories,
        },
    )


def _refresh_constituency_analytics() -> None:
    for constituency in Constituency.objects.all():
        issues = Issue.objects.filter(constituency=constituency)
        total_issues = issues.count()
        open_issues = issues.exclude(status__in=[IssueStatus.CLOSED, IssueStatus.RESOLVED]).count()
        resolved_issues = issues.filter(status__in=[IssueStatus.RESOLVED, IssueStatus.CLOSED]).count()
        top_category = (
            issues.values("category").annotate(total=Count("id")).order_by("-total").values_list("category", flat=True).first()
            or ""
        )
        ConstituencyAnalytics.objects.update_or_create(
            constituency=constituency,
            defaults={
                "total_issues": total_issues,
                "open_issues": open_issues,
                "resolved_issues": resolved_issues,
                "resolution_rate": _percentage(resolved_issues, total_issues),
                "average_resolution_hours": _average_resolution_hours(issues),
                "top_category": top_category,
            },
        )


def _refresh_representative_analytics() -> None:
    for representative in Representative.objects.select_related("constituency"):
        issues = Issue.objects.filter(constituency=representative.constituency)
        total_issues = issues.count()
        open_issues = issues.exclude(status__in=[IssueStatus.CLOSED, IssueStatus.RESOLVED]).count()
        resolved_issues = issues.filter(status__in=[IssueStatus.RESOLVED, IssueStatus.CLOSED]).count()
        RepresentativeAnalytics.objects.update_or_create(
            representative=representative,
            defaults={
                "total_issues": total_issues,
                "open_issues": open_issues,
                "resolved_issues": resolved_issues,
                "resolution_rate": _percentage(resolved_issues, total_issues),
                "average_resolution_hours": _average_resolution_hours(issues),
            },
        )


def _percentage(numerator: int, denominator: int) -> Decimal:
    if denominator == 0:
        return Decimal("0")
    return Decimal(str(round((numerator / denominator) * 100, 2)))


def _average_resolution_hours(queryset) -> Decimal:
    resolved = queryset.filter(status__in=[IssueStatus.RESOLVED, IssueStatus.CLOSED]).annotate(
        resolution_age=ExpressionWrapper(F("updated_at") - F("created_at"), output_field=fields.DurationField())
    )
    average = resolved.aggregate(value=Avg("resolution_age"))["value"]
    if not average:
        return Decimal("0")
    return Decimal(str(round(average.total_seconds() / 3600, 2)))
