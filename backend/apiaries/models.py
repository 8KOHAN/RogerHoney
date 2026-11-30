from django.db import models
from django.db.models import Q


class Apiary(models.Model):
    name = models.CharField(max_length=120, verbose_name="Назва")
    location = models.CharField(max_length=180, verbose_name="Розташування")
    description = models.TextField(verbose_name="Опис")
    hive_count = models.PositiveIntegerField(default=0, verbose_name="Кількість вуликів")
    established_year = models.PositiveSmallIntegerField(null=True, blank=True, verbose_name="Рік заснування")

    class Meta:
        ordering = ("name",)
        verbose_name = "Пасіка"
        verbose_name_plural = "Пасіки"
        constraints = [
            models.CheckConstraint(condition=~Q(name="") & ~Q(location=""), name="apiary_name_loc"),
            models.CheckConstraint(condition=Q(established_year__isnull=True) | Q(established_year__gte=1800, established_year__lte=2100), name="apiary_year_range"),
        ]

    def __str__(self):
        return self.name
