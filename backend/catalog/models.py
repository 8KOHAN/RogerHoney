from decimal import Decimal

from django.core.validators import MaxValueValidator, MinValueValidator
from django.conf import settings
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
    # The base price remains for backward compatibility. When variants exist,
    # the API and product cards use the lowest active variant price.
    price = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        validators=[MinValueValidator(Decimal("0.01"))],
        verbose_name="Ціна",
    )
    # Kept for backwards compatibility with older records that stored an external URL.
    image_url = models.URLField(blank=True, default="", verbose_name="Старе URL зображення")
    image = models.ImageField(upload_to="products/", blank=True, null=True, verbose_name="Старе зображення")
    categories = models.ManyToManyField(Category, related_name="products", verbose_name="Категорії")

    class Meta:
        ordering = ("name",)
        verbose_name = "Товар"
        verbose_name_plural = "Товари"
        constraints = [
            models.CheckConstraint(condition=~Q(name=""), name="prod_name_not_empty"),
            models.CheckConstraint(condition=Q(price__gt=0), name="prod_price_positive"),
        ]

    def delete(self, *args, **kwargs):
        legacy_image = self.image
        for photo in list(self.gallery_images.all()):
            photo.delete()
        super().delete(*args, **kwargs)
        if legacy_image and legacy_image.name:
            legacy_image.delete(save=False)

    @property
    def lowest_active_price(self):
        variants = list(self.variants.all())
        active_variants = [variant for variant in variants if variant.is_active]
        candidates = active_variants or variants
        cheapest = min(candidates, key=lambda variant: (variant.price, variant.sort_order, variant.id)) if candidates else None
        return cheapest.price if cheapest else self.price

    def __str__(self):
        return self.name


class ProductVariant(models.Model):
    product = models.ForeignKey(
        Product,
        on_delete=models.CASCADE,
        related_name="variants",
        verbose_name="Товар",
    )
    amount = models.DecimalField(
        max_digits=10,
        decimal_places=3,
        validators=[MinValueValidator(Decimal("0.001"))],
        verbose_name="Кількість в упаковці",
    )
    unit = models.CharField(max_length=20, verbose_name="Одиниця виміру")
    price = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        validators=[MinValueValidator(Decimal("0.01"))],
        verbose_name="Ціна варіанта",
    )
    sort_order = models.PositiveIntegerField(default=0, verbose_name="Порядок")
    is_active = models.BooleanField(default=True, verbose_name="Доступний для вибору")

    class Meta:
        ordering = ("sort_order", "id")
        verbose_name = "Варіант фасування"
        verbose_name_plural = "Варіанти фасування"
        constraints = [
            models.CheckConstraint(condition=Q(amount__gt=0), name="variant_amount_positive"),
            models.CheckConstraint(condition=Q(price__gt=0), name="variant_price_positive"),
            models.CheckConstraint(condition=~Q(unit=""), name="variant_unit_not_empty"),
        ]

    def __str__(self):
        amount = f"{self.amount.normalize():f}"
        return f"{self.product.name} — {amount} {self.unit}"


class ProductImage(models.Model):
    product = models.ForeignKey(
        Product,
        on_delete=models.CASCADE,
        related_name="gallery_images",
        verbose_name="Товар",
    )
    image = models.ImageField(upload_to="products/gallery/", blank=True, null=True, verbose_name="Файл зображення")
    # Supports legacy URL-only images without downloading third-party files.
    external_url = models.URLField(max_length=1000, blank=True, default="", verbose_name="Зовнішній URL")
    sort_order = models.PositiveIntegerField(default=0, verbose_name="Порядок відображення")
    is_primary = models.BooleanField(default=False, verbose_name="Головне зображення")

    class Meta:
        ordering = ("sort_order", "id")
        verbose_name = "Зображення товару"
        verbose_name_plural = "Галерея товару"

    def delete(self, *args, **kwargs):
        image = self.image
        super().delete(*args, **kwargs)
        if image and image.name:
            image.delete(save=False)

    def __str__(self):
        return f"Зображення: {self.product.name}"


class ProductComment(models.Model):
    product = models.ForeignKey(
        Product,
        on_delete=models.CASCADE,
        related_name="comments",
        verbose_name="Товар",
    )
    author = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="product_comments",
        verbose_name="Автор",
    )
    text = models.TextField(max_length=2000, verbose_name="Коментар")
    created_at = models.DateTimeField(auto_now_add=True, verbose_name="Створено")

    class Meta:
        ordering = ("-created_at", "-id")
        verbose_name = "Коментар до товару"
        verbose_name_plural = "Коментарі до товарів"
        constraints = [
            models.CheckConstraint(condition=~Q(text=""), name="product_comment_not_empty"),
        ]

    def __str__(self):
        return f"{self.author.username} — {self.product.name}"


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


class CatalogSettings(models.Model):
    """Global public catalog display settings (stored as a singleton row)."""

    products_per_page = models.PositiveSmallIntegerField(
        default=12,
        validators=[MinValueValidator(1), MaxValueValidator(60)],
        verbose_name="Кількість товарів на сторінці",
    )
    updated_at = models.DateTimeField(auto_now=True, verbose_name="Оновлено")

    class Meta:
        db_table = "catalog_settings"
        verbose_name = "Налаштування каталогу"
        verbose_name_plural = "Налаштування каталогу"
        constraints = [
            models.CheckConstraint(
                condition=Q(products_per_page__gte=1) & Q(products_per_page__lte=60),
                name="catalog_products_per_page_range",
            ),
        ]

    @classmethod
    def get_solo(cls):
        settings, _ = cls.objects.get_or_create(pk=1, defaults={"products_per_page": 12})
        return settings

    def __str__(self):
        return f"Товарів на сторінці: {self.products_per_page}"
