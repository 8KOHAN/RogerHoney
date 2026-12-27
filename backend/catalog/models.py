from decimal import Decimal
import re

from django.conf import settings
from django.core.validators import MaxValueValidator, MinValueValidator, RegexValidator
from django.db import models
from django.db.models import Q
from django.utils.translation import gettext_lazy as _


LANGUAGE_CODE_PATTERN = r"^[a-z]{2,8}(?:-[a-z0-9]{1,8})*$"
LANGUAGE_CODE_REGEX = re.compile(LANGUAGE_CODE_PATTERN)


def normalize_language_code(value):
    """Normalize a BCP 47-like language tag to the app's lowercase format."""
    return (value or "").strip().replace("_", "-").lower()


class CatalogLanguage(models.Model):
    """A language enabled for product and category content."""

    code = models.CharField(
        max_length=35,
        unique=True,
        validators=[RegexValidator(
            regex=LANGUAGE_CODE_PATTERN,
            message=_("Вкажіть коректний код мови, наприклад uk, en або pt-br."),
        )],
        verbose_name=_("Код мови"),
    )
    name = models.CharField(max_length=80, verbose_name=_("Назва мови"))
    native_name = models.CharField(max_length=80, verbose_name=_("Назва рідною мовою"))
    is_active = models.BooleanField(default=True, db_index=True, verbose_name=_("Активна"))
    sort_order = models.PositiveSmallIntegerField(default=0, verbose_name=_("Порядок"))
    created_at = models.DateTimeField(auto_now_add=True, verbose_name=_("Створено"))
    updated_at = models.DateTimeField(auto_now=True, verbose_name=_("Оновлено"))

    class Meta:
        ordering = ("sort_order", "code")
        verbose_name = _("Мова каталогу")
        verbose_name_plural = _("Мови каталогу")
        constraints = [
            models.CheckConstraint(condition=~Q(code=""), name="catalog_language_code_not_empty"),
            models.CheckConstraint(condition=~Q(name=""), name="catalog_language_name_not_empty"),
            models.CheckConstraint(condition=~Q(native_name=""), name="catalog_language_native_name_not_empty"),
        ]

    @property
    def is_default(self):
        return self.code == normalize_language_code(
            getattr(settings, "CATALOG_DEFAULT_LANGUAGE", "uk")
        )

    @property
    def is_required(self):
        """Whether the catalog language is required by application settings."""
        configured_codes = {
            normalize_language_code(code)
            for code, _label in getattr(settings, "LANGUAGES", ())
        }
        return self.is_default or self.code in configured_codes

    def save(self, *args, **kwargs):
        self.code = normalize_language_code(self.code)
        super().save(*args, **kwargs)

    def __str__(self):
        return f"{self.native_name} ({self.code})"


class CatalogTranslatableModelMixin:
    """Resolve a translation, falling back to the catalog default language."""

    def get_translation(self, language_code=None):
        fallback_code = normalize_language_code(
            getattr(settings, "CATALOG_DEFAULT_LANGUAGE", "uk")
        )
        requested_code = normalize_language_code(language_code or fallback_code)

        prefetched = getattr(self, "_prefetched_objects_cache", {}).get("translations")
        translations = prefetched if prefetched is not None else self.translations.select_related("language")
        by_code = {translation.language.code: translation for translation in translations}

        return by_code.get(requested_code) or by_code.get(fallback_code)


class Category(CatalogTranslatableModelMixin, models.Model):
    slug = models.SlugField(max_length=100, unique=True, verbose_name=_("URL-код"))
    parent = models.ForeignKey(
        "self",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="children",
        verbose_name=_("Батьківська категорія"),
    )

    class Meta:
        ordering = ("id",)
        verbose_name = _("Категорія")
        verbose_name_plural = _("Категорії")

    def __str__(self):
        translation = self.get_translation()
        return translation.name if translation else f"{_('Категорія')} #{self.pk}"


class Product(CatalogTranslatableModelMixin, models.Model):
    # The base price remains for backwards compatibility. When variants exist,
    # the API and product cards use the lowest active variant price.
    price = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        validators=[MinValueValidator(Decimal("0.01"))],
        verbose_name=_("Ціна"),
    )
    # Kept for backwards compatibility with older records that stored an external URL.
    image_url = models.URLField(blank=True, default="", verbose_name=_("Старе URL зображення"))
    image = models.ImageField(
        upload_to="products/",
        blank=True,
        null=True,
        verbose_name=_("Старе зображення"),
    )
    categories = models.ManyToManyField(Category, related_name="products", verbose_name=_("Категорії"))

    class Meta:
        ordering = ("id",)
        verbose_name = _("Товар")
        verbose_name_plural = _("Товари")
        constraints = [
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
        cheapest = (
            min(candidates, key=lambda variant: (variant.price, variant.sort_order, variant.id))
            if candidates
            else None
        )
        return cheapest.price if cheapest else self.price

    def __str__(self):
        translation = self.get_translation()
        return translation.name if translation else f"{_('Товар')} #{self.pk}"


class CategoryTranslation(models.Model):
    category = models.ForeignKey(
        Category,
        on_delete=models.CASCADE,
        related_name="translations",
        verbose_name=_("Категорія"),
    )
    language = models.ForeignKey(
        CatalogLanguage,
        on_delete=models.PROTECT,
        related_name="category_translations",
        verbose_name=_("Мова"),
    )
    name = models.CharField(max_length=100, verbose_name=_("Назва"))
    description = models.TextField(blank=True, default="", verbose_name=_("Опис"))
    created_at = models.DateTimeField(auto_now_add=True, verbose_name=_("Створено"))
    updated_at = models.DateTimeField(auto_now=True, verbose_name=_("Оновлено"))

    class Meta:
        ordering = ("language__sort_order", "language__code")
        verbose_name = _("Переклад категорії")
        verbose_name_plural = _("Переклади категорій")
        constraints = [
            models.UniqueConstraint(fields=("category", "language"), name="category_translation_language_unique"),
            models.CheckConstraint(condition=~Q(name=""), name="category_translation_name_not_empty"),
        ]

    def __str__(self):
        return f"{self.category_id} — {self.language.code}: {self.name}"


class ProductTranslation(models.Model):
    product = models.ForeignKey(
        Product,
        on_delete=models.CASCADE,
        related_name="translations",
        verbose_name=_("Товар"),
    )
    language = models.ForeignKey(
        CatalogLanguage,
        on_delete=models.PROTECT,
        related_name="product_translations",
        verbose_name=_("Мова"),
    )
    name = models.CharField(max_length=150, verbose_name=_("Назва"))
    description = models.TextField(blank=True, default="", verbose_name=_("Опис"))
    created_at = models.DateTimeField(auto_now_add=True, verbose_name=_("Створено"))
    updated_at = models.DateTimeField(auto_now=True, verbose_name=_("Оновлено"))

    class Meta:
        ordering = ("language__sort_order", "language__code")
        verbose_name = _("Переклад товару")
        verbose_name_plural = _("Переклади товарів")
        constraints = [
            models.UniqueConstraint(fields=("product", "language"), name="product_translation_language_unique"),
            models.CheckConstraint(condition=~Q(name=""), name="product_translation_name_not_empty"),
        ]

    def __str__(self):
        return f"{self.product_id} — {self.language.code}: {self.name}"


class ProductVariant(models.Model):
    product = models.ForeignKey(
        Product,
        on_delete=models.CASCADE,
        related_name="variants",
        verbose_name=_("Товар"),
    )
    amount = models.DecimalField(
        max_digits=10,
        decimal_places=3,
        validators=[MinValueValidator(Decimal("0.001"))],
        verbose_name=_("Кількість в упаковці"),
    )
    unit = models.CharField(max_length=20, verbose_name=_("Одиниця виміру"))
    price = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        validators=[MinValueValidator(Decimal("0.01"))],
        verbose_name=_("Ціна варіанта"),
    )
    sort_order = models.PositiveIntegerField(default=0, verbose_name=_("Порядок"))
    is_active = models.BooleanField(default=True, verbose_name=_("Доступний для вибору"))

    class Meta:
        ordering = ("sort_order", "id")
        verbose_name = _("Варіант фасування")
        verbose_name_plural = _("Варіанти фасування")
        constraints = [
            models.CheckConstraint(condition=Q(amount__gt=0), name="variant_amount_positive"),
            models.CheckConstraint(condition=Q(price__gt=0), name="variant_price_positive"),
            models.CheckConstraint(condition=~Q(unit=""), name="variant_unit_not_empty"),
        ]

    def __str__(self):
        amount = f"{self.amount.normalize():f}"
        translation = self.product.get_translation()
        product_name = translation.name if translation else f"{_('Товар')} #{self.product_id}"
        return f"{product_name} — {amount} {self.unit}"


class ProductImage(models.Model):
    product = models.ForeignKey(
        Product,
        on_delete=models.CASCADE,
        related_name="gallery_images",
        verbose_name=_("Товар"),
    )
    image = models.ImageField(
        upload_to="products/gallery/",
        blank=True,
        null=True,
        verbose_name=_("Файл зображення"),
    )
    # Supports legacy URL-only images without downloading third-party files.
    external_url = models.URLField(max_length=1000, blank=True, default="", verbose_name=_("Зовнішній URL"))
    sort_order = models.PositiveIntegerField(default=0, verbose_name=_("Порядок відображення"))
    is_primary = models.BooleanField(default=False, verbose_name=_("Головне зображення"))

    class Meta:
        ordering = ("sort_order", "id")
        verbose_name = _("Зображення товару")
        verbose_name_plural = _("Галерея товару")

    def delete(self, *args, **kwargs):
        image = self.image
        super().delete(*args, **kwargs)
        if image and image.name:
            image.delete(save=False)

    def __str__(self):
        translation = self.product.get_translation()
        product_name = translation.name if translation else f"{_('Товар')} #{self.product_id}"
        return f"{_('Зображення')}: {product_name}"


class ProductComment(models.Model):
    product = models.ForeignKey(
        Product,
        on_delete=models.CASCADE,
        related_name="comments",
        verbose_name=_("Товар"),
    )
    author = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="product_comments",
        verbose_name=_("Автор"),
    )
    parent = models.ForeignKey(
        "self",
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name="replies",
        verbose_name=_("Гілка коментаря"),
    )
    reply_to = models.ForeignKey(
        "self",
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name="reply_references",
        verbose_name=_("Відповідь на повідомлення"),
    )
    text = models.TextField(max_length=2000, verbose_name=_("Коментар"))
    created_at = models.DateTimeField(auto_now_add=True, verbose_name=_("Створено"))

    class Meta:
        ordering = ("-created_at", "-id")
        verbose_name = _("Коментар до товару")
        verbose_name_plural = _("Коментарі до товарів")
        constraints = [
            models.CheckConstraint(condition=~Q(text=""), name="product_comment_not_empty"),
        ]

    def __str__(self):
        translation = self.product.get_translation()
        product_name = translation.name if translation else f"{_('Товар')} #{self.product_id}"
        return f"{self.author.username} — {product_name}"


class Review(models.Model):
    author_name = models.CharField(max_length=100, verbose_name=_("Автор"))
    text = models.TextField(verbose_name=_("Відгук"))
    rating = models.PositiveSmallIntegerField(
        validators=[MinValueValidator(1), MaxValueValidator(5)],
        verbose_name=_("Оцінка"),
    )
    is_published = models.BooleanField(default=False, verbose_name=_("Опубліковано"))
    created_at = models.DateTimeField(auto_now_add=True, verbose_name=_("Створено"))

    class Meta:
        ordering = ("-created_at",)
        verbose_name = _("Відгук")
        verbose_name_plural = _("Відгуки")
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
        verbose_name=_("Кількість товарів на сторінці"),
    )
    updated_at = models.DateTimeField(auto_now=True, verbose_name=_("Оновлено"))

    class Meta:
        db_table = "catalog_settings"
        verbose_name = _("Налаштування каталогу")
        verbose_name_plural = _("Налаштування каталогу")
        constraints = [
            models.CheckConstraint(
                condition=Q(products_per_page__gte=1) & Q(products_per_page__lte=60),
                name="catalog_products_per_page_range",
            ),
        ]

    @classmethod
    def get_solo(cls):
        settings_row, _ = cls.objects.get_or_create(pk=1, defaults={"products_per_page": 12})
        return settings_row

    def __str__(self):
        return f"{_('Товарів на сторінці')}: {self.products_per_page}"
