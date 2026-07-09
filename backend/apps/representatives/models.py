from django.db import models

from apps.constituencies.models import Constituency
from apps.representatives.constants import RepresentativeRole


class Representative(models.Model):
    constituency = models.ForeignKey(Constituency, on_delete=models.CASCADE, related_name="representatives")
    name = models.CharField(max_length=160)
    role = models.CharField(max_length=32, choices=RepresentativeRole.choices)
    party = models.CharField(max_length=120)
    term_start = models.DateField()
    term_end = models.DateField(null=True, blank=True)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ("name",)
