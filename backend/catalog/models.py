from django.core.validators import MaxValueValidator, MinValueValidator
from django.db import models
from django.db.models import Q


class Category(models.Model):
    name = models.CharField(max_length=100, verbose_name="Назва")
    slug = models.SlugField(max_length=100, unique=True, verbose_name="URL-код")
    description = models.TextField(blank=True, verbose_name="Опис")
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
            models.CheckConstraint(condition=~Q(name=""), name="cat_name_not_empty"),
        ]

    def __str__(self):
        return self.name


class Product(models.Model):
    name = models.CharField(max_length=150, verbose_name="Назва")
    description = models.TextField(verbose_name="Опис")
    price = models.DecimalField(max_digits=10, decimal_places=2, validators=[MinValueValidator(0.01)], verbose_name="Ціна")
    # Kept for backwards compatibility with older records that stored an external URL.
    image_url = models.URLField(blank=True, default="", verbose_name="Старе URL зображення")
    image = models.ImageField(upload_to="products/", blank=True, null=True, verbose_name="Зображення")
    category = models.ForeignKey(Category, on_delete=models.PROTECT, related_name="products", verbose_name="Категорія")

    class Meta:
        ordering = ("name",)
        verbose_name = "Товар"
        verbose_name_plural = "Товари"
        constraints = [
            models.CheckConstraint(condition=~Q(name=""), name="prod_name_not_empty"),
            models.CheckConstraint(condition=Q(price__gt=0), name="prod_price_positive"),
        ]

    def delete(self, *args, **kwargs):
        image = self.image
        super().delete(*args, **kwargs)
        if image and image.name:
            image.delete(save=False)

    def __str__(self):
        return self.name


class Review(models.Model):
    author_name = models.CharField(max_length=100, verbose_name="Автор")
    text = models.TextField(verbose_name="Відгук")
    rating = models.PositiveSmallIntegerField(validators=[MinValueValidator(1), MaxValueValidator(5)], verbose_name="Оцінка")
    is_published = models.BooleanField(default=False, verbose_name="Опубліковано")
    created_at = models.DateTimeField(auto_now_add=True, verbose_name="Створено")

    class Meta:
        ordering = ("-created_at",)
        verbose_name = "Відгук"
        verbose_name_plural = "Відгуки"
        constraints = [
            models.CheckConstraint(condition=Q(rating__gte=1, rating__lte=5), name="review_rating_range"),
            models.CheckConstraint(condition=~Q(author_name="") & ~Q(text=""), name="review_fields_not_empty"),
        ]

    def __str__(self):
        return f"{self.author_name} — {self.rating}/5"
