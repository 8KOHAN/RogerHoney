from django.db import models


class Article(models.Model):
    title = models.CharField(max_length=180, verbose_name="Заголовок")
    slug = models.SlugField(max_length=180, unique=True, verbose_name="URL-адреса")
    excerpt = models.CharField(max_length=280, verbose_name="Короткий опис")
    content = models.TextField(verbose_name="Текст")
    is_published = models.BooleanField(default=True, verbose_name="Опубліковано")

    class Meta:
        ordering = ("title",)
        verbose_name = "Стаття"
        verbose_name_plural = "Статті"

        constraints = [
            models.CheckConstraint(
                condition=~models.Q(title=""),
                name="article_title_not_empty",
            ),
            models.CheckConstraint(
                condition=~models.Q(excerpt=""),
                name="article_excerpt_not_empty",
            ),
        ]

        indexes = [
            models.Index(
                fields=["is_published", "title"],
                name="article_pub_title_idx",
            ),
        ]

    def __str__(self):
        return self.title
