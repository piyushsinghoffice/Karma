from django.contrib.gis.geos import MultiPolygon, Polygon
from django.core.management.base import BaseCommand

from apps.constituencies.models import Constituency, District, State, Ward
from apps.representatives.models import Representative


class Command(BaseCommand):
    help = "Seed example Indian state, district, constituency, ward, and representative data."

    def handle(self, *args, **options):
        state, _ = State.objects.get_or_create(
            code="DL",
            defaults={"name": "Delhi", "boundary": _multipolygon(76.95, 28.40, 77.35, 28.90)},
        )
        district, _ = District.objects.get_or_create(
            state=state,
            name="New Delhi",
            defaults={"boundary": _multipolygon(77.10, 28.52, 77.28, 28.68)},
        )
        constituency, _ = Constituency.objects.get_or_create(
            district=district,
            code="ND-01",
            defaults={"name": "New Delhi Central", "boundary": _multipolygon(77.12, 28.54, 77.24, 28.66)},
        )
        Ward.objects.get_or_create(
            constituency=constituency,
            number="42",
            defaults={"name": "Connaught Place Ward", "boundary": _multipolygon(77.16, 28.60, 77.23, 28.64)},
        )
        Representative.objects.get_or_create(
            constituency=constituency,
            name="Asha Mehra",
            role="councillor",
            defaults={"party": "Independent", "term_start": "2025-01-01", "is_active": True},
        )
        Representative.objects.get_or_create(
            constituency=constituency,
            name="Rohan Verma",
            role="mla",
            defaults={"party": "Civic Reform Party", "term_start": "2025-01-01", "is_active": True},
        )
        self.stdout.write(self.style.SUCCESS("Example civic geography seeded."))


def _multipolygon(west: float, south: float, east: float, north: float) -> MultiPolygon:
    polygon = Polygon.from_bbox((west, south, east, north))
    polygon.srid = 4326
    return MultiPolygon(polygon, srid=4326)
