from django.core.validators import MaxValueValidator, MinValueValidator
from django.db import models


class Category(models.Model):
    name = models.CharField(max_length=100, verbose_name="Назва")
    slug = models.SlugField(max_length=100, unique=True, verbose_name="URL-адреса")
    description = models.TextField(verbose_name="Опис")
    parent = models.ForeignKey(
        "self",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="children",
        verbose_name="Батьківська категорія",
    )

    class Meta:
        ordering = ("name",)
        verbose_name = "Категорія"
        verbose_name_plural = "Категорії"

        constraints = [
            models.CheckConstraint(
                condition=~models.Q(name=""),
                name="cat_name_not_empty",
            ),
        ]

        indexes = [
            models.Index(
                fields=["parent", "name"],
                name="cat_parent_name_idx",
            ),
        ]

    def __str__(self):
        return self.name


class Product(models.Model):
    name = models.CharField(max_length=150, verbose_name="Назва")
    description = models.TextField(verbose_name="Опис")
    price = models.DecimalField(max_digits=10, decimal_places=2, verbose_name="Ціна")
    category = models.ForeignKey(
        Category,
        on_delete=models.PROTECT,
        related_name="products",
        verbose_name="Категорія",
    )
    image_url = models.URLField(blank=True, verbose_name="Зображення (URL)")

    class Meta:
        ordering = ("name",)
        verbose_name = "Продукт"
        verbose_name_plural = "Продукти"

        constraints = [
            models.CheckConstraint(
                condition=~models.Q(name=""),
                name="prod_name_not_empty",
            ),
            models.CheckConstraint(
                condition=models.Q(price__gt=0),
                name="prod_price_positive",
            ),
        ]

        indexes = [
            models.Index(
                fields=["category", "price"],
                name="prod_cat_price_idx",
            ),
            models.Index(
                fields=["name"],
                name="prod_name_idx",
            ),
        ]

    def __str__(self):
        return self.name


class Review(models.Model):
    author_name = models.CharField(max_length=100, verbose_name="Ім'я автора")
    text = models.TextField(verbose_name="Відгук")
    rating = models.PositiveSmallIntegerField(
        default=5,
        validators=[MinValueValidator(1), MaxValueValidator(5)],
        verbose_name="Оцінка",
    )
    is_published = models.BooleanField(default=False, verbose_name="Опубліковано")
    created_at = models.DateTimeField(auto_now_add=True, verbose_name="Дата створення")

    class Meta:
        ordering = ("-created_at",)
        verbose_name = "Відгук"
        verbose_name_plural = "Відгуки"

        constraints = [
            models.CheckConstraint(
                condition=models.Q(rating__gte=1, rating__lte=5),
                name="review_rating_range",
            ),
            models.CheckConstraint(
                condition=(
                    ~models.Q(author_name="")
                    & ~models.Q(text="")
                ),
                name="review_fields_not_empty",
            ),
        ]

        indexes = [
            models.Index(
                fields=["is_published", "-created_at"],
                name="review_pub_created_idx",
            ),
        ]

    def __str__(self):
        return f"{self.author_name} — {self.rating}/5"
