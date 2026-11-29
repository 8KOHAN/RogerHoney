from django.db import models


class Apiary(models.Model):
    name = models.CharField(max_length=120, verbose_name="Назва пасіки")
    location = models.CharField(max_length=180, verbose_name="Розташування")
    description = models.TextField(verbose_name="Опис")
    hive_count = models.PositiveIntegerField(default=0, verbose_name="Кількість вуликів")
    established_year = models.PositiveSmallIntegerField(
        null=True,
        blank=True,
        verbose_name="Рік заснування",
    )

    class Meta:
        ordering = ("name",)
        verbose_name = "Пасіка"
        verbose_name_plural = "Пасіки"

        constraints = [
            models.CheckConstraint(
                condition=(
                    ~models.Q(name="")
                    & ~models.Q(location="")
                ),
                name="apiary_name_loc",
            ),
            models.CheckConstraint(
                condition=(
                    models.Q(established_year__isnull=True)
                    | (
                        models.Q(established_year__gte=1800)
                        & models.Q(established_year__lte=2100)
                    )
                ),
                name="apiary_year_range",
            ),
        ]

        indexes = [
            models.Index(
                fields=["location"],
                name="apiary_location_idx",
            ),
        ]

    def __str__(self):
        return self.name
