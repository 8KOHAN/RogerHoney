from django.db import models
from django.db.models import Q
from django.utils.translation import gettext_lazy as _


class Article(models.Model):
    title = models.CharField(max_length=180, verbose_name=_("Заголовок"))
    slug = models.SlugField(max_length=180, unique=True, verbose_name=_("URL-код"))
    excerpt = models.CharField(max_length=280, verbose_name=_("Короткий опис"))
    content = models.TextField(verbose_name=_("Текст"))
    is_published = models.BooleanField(default=False, verbose_name=_("Опубліковано"))

    class Meta:
        ordering = ("-id",)
        verbose_name = _("Стаття")
        verbose_name_plural = _("Статті")
        constraints = [
            models.CheckConstraint(
                condition=~Q(title="") & ~Q(excerpt=""),
                name="article_title_not_empty",
            ),
        ]

    def __str__(self):
        return self.title
