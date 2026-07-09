from django.contrib.gis.geos import Point

from apps.constituencies.models import Constituency, District, State, Ward


def build_point(*, latitude: float, longitude: float) -> Point:
    return Point(longitude, latitude, srid=4326)


def resolve_administrative_area(*, latitude: float, longitude: float) -> dict:
    point = build_point(latitude=latitude, longitude=longitude)
    ward = Ward.objects.filter(boundary__covers=point).select_related("constituency__district__state").first()
    if ward:
        return {
            "state": ward.constituency.district.state,
            "district": ward.constituency.district,
            "constituency": ward.constituency,
            "ward": ward,
        }

    constituency = Constituency.objects.filter(boundary__covers=point).select_related("district__state").first()
    if constituency:
        return {
            "state": constituency.district.state,
            "district": constituency.district,
            "constituency": constituency,
            "ward": None,
        }

    district = District.objects.filter(boundary__covers=point).select_related("state").first()
    if district:
        return {"state": district.state, "district": district, "constituency": None, "ward": None}

    state = State.objects.filter(boundary__covers=point).first()
    return {"state": state, "district": None, "constituency": None, "ward": None}
