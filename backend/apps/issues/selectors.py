from django.contrib.gis.geos import Point

from apps.issues.models import Issue


def nearby_issues(*, latitude: float, longitude: float, radius_meters: int):
    point = Point(longitude, latitude, srid=4326)
    return Issue.objects.filter(location__distance_lte=(point, radius_meters))
