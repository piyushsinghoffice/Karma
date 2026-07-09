from django.contrib.gis.db import models


class State(models.Model):
    name = models.CharField(max_length=120, unique=True)
    code = models.CharField(max_length=8, unique=True)
    boundary = models.MultiPolygonField(srid=4326, geography=True, null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ("name",)


class District(models.Model):
    state = models.ForeignKey(State, on_delete=models.CASCADE, related_name="districts")
    name = models.CharField(max_length=120)
    boundary = models.MultiPolygonField(srid=4326, geography=True, null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ("name",)
        constraints = [models.UniqueConstraint(fields=["state", "name"], name="unique_district_per_state")]


class Constituency(models.Model):
    district = models.ForeignKey(District, on_delete=models.CASCADE, related_name="constituencies")
    name = models.CharField(max_length=140)
    code = models.CharField(max_length=32, unique=True)
    boundary = models.MultiPolygonField(srid=4326, geography=True, null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ("name",)


class Ward(models.Model):
    constituency = models.ForeignKey(Constituency, on_delete=models.CASCADE, related_name="wards")
    name = models.CharField(max_length=140)
    number = models.CharField(max_length=16)
    boundary = models.MultiPolygonField(srid=4326, geography=True, null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ("number", "name")
        constraints = [models.UniqueConstraint(fields=["constituency", "number"], name="unique_ward_per_constituency")]
