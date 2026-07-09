from __future__ import annotations

from apps.issues.constants import IssueSeverity
from apps.issues.models import Issue


KEYWORD_SEVERITY = {
    "sinkhole": IssueSeverity.CRITICAL,
    "flood": IssueSeverity.HIGH,
    "danger": IssueSeverity.HIGH,
    "accident": IssueSeverity.HIGH,
    "blocked": IssueSeverity.MEDIUM,
}


def classify_issue(*, title: str, description: str, category: str) -> dict:
    text = f"{title} {description}".lower()
    for keyword, severity in KEYWORD_SEVERITY.items():
        if keyword in text:
            return {"severity": severity, "source": f"keyword:{keyword}", "category": category}
    return {"severity": IssueSeverity.MEDIUM, "source": "default", "category": category}


def detect_duplicate_issue(*, latitude: float, longitude: float, category: str) -> tuple[float, Issue | None]:
    candidates = Issue.objects.filter(
        category=category,
        latitude__gte=latitude - 0.0008,
        latitude__lte=latitude + 0.0008,
        longitude__gte=longitude - 0.0008,
        longitude__lte=longitude + 0.0008,
    ).order_by("-created_at")
    duplicate = candidates.first()
    return (0.8 if duplicate else 0.0, duplicate)


def verify_resolution(*, before_image_count: int, after_image_count: int, note: str) -> dict:
    score = 35
    if before_image_count:
        score += 20
    if after_image_count:
        score += min(35, after_image_count * 20)
    if note.strip():
        score += 10
    confidence = min(100, score)
    return {"confidence": confidence, "source": "rule_based_resolution_v1"}
