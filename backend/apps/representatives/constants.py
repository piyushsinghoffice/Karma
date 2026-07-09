from django.db import models


class RepresentativeRole(models.TextChoices):
    MLA = "mla", "MLA"
    MP = "mp", "MP"
    COUNCILLOR = "councillor", "Councillor"
