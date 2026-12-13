from decimal import Decimal

from django.test import TestCase

from apiaries.models import Apiary
from journal.models import Article
from .models import (
    CatalogLanguage,
    Category,
    CategoryTranslation,
    Product,
    ProductComment,
    ProductTranslation,
    Review,
)
from .templatetags.company_filters import format_price


class CatalogModelTests(TestCase):
    def setUp(self):
        self.category = Category.objects.create(slug="natural-honey")
        CategoryTranslation.objects.create(
            category=self.category,
            language=CatalogLanguage.objects.get(code="uk"),
            name="Натуральний мед",
            description="Мед із пасіки.",
        )

    def test_product_uses_category_relationship(self):
        product = Product.objects.create(price=Decimal("250.00"))
        ProductTranslation.objects.create(
            product=product,
            language=CatalogLanguage.objects.get(code="uk"),
            name="Мед різнотрав'я",
            description="Натуральний мед.",
        )
        product.categories.add(self.category)
        self.assertEqual(list(product.categories.all()), [self.category])

    def test_all_five_models_are_available(self):
        model_names = {model.__name__ for model in (Category, Product, ProductComment, Apiary, Article, Review)}
        self.assertEqual(model_names, {"Category", "Product", "ProductComment", "Apiary", "Article", "Review"})

    def test_price_filter_formats_hryvnia(self):
        self.assertEqual(format_price(Decimal("1250.00")), "1 250 ₴")
