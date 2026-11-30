from django.db import models
from django.db.models import Q


class Article(models.Model):
    title = models.CharField(max_length=180, verbose_name="Заголовок")
    slug = models.SlugField(max_length=180, unique=True, verbose_name="URL-код")
    excerpt = models.CharField(max_length=280, verbose_name="Короткий опис")
    content = models.TextField(verbose_name="Текст")
    is_published = models.BooleanField(default=False, verbose_name="Опубліковано")

    class Meta:
        ordering = ("-id",)
        verbose_name = "Стаття"
        verbose_name_plural = "Статті"
        constraints = [
            models.CheckConstraint(
                condition=~Q(title="") & ~Q(excerpt=""),
                name="article_title_not_empty",
            ),
        ]

    def __str__(self):
        return self.title
