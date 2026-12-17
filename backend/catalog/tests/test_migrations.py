"""Regression tests for preserving catalog data during localization rollout."""

from decimal import Decimal

from django.db import connection
from django.db.migrations.executor import MigrationExecutor
from django.test import TransactionTestCase


class CatalogLocalizationMigrationTests(TransactionTestCase):
    """The schema migration must preserve catalog text and non-text relations."""

    migrate_from = ("catalog", "0004_catalogsettings")
    migrate_to = ("catalog", "0005_cataloglanguage_categorytranslation_and_more")

    def setUp(self):
        super().setUp()
        executor = MigrationExecutor(connection)
        executor.migrate([self.migrate_from])

        old_apps = executor.loader.project_state([self.migrate_from]).apps
        Category = old_apps.get_model("catalog", "Category")
        Product = old_apps.get_model("catalog", "Product")
        ProductVariant = old_apps.get_model("catalog", "ProductVariant")
        ProductImage = old_apps.get_model("catalog", "ProductImage")

        parent_category = Category.objects.create(
            name="Продукти пасіки",
            slug="apiary-products",
            description="Батьківська категорія.",
        )
        category = Category.objects.create(
            name="Акацієвий мед",
            slug="acacia-honey",
            description="Категорія з наявним описом.",
            parent=parent_category,
        )
        product = Product.objects.create(
            name="Мед з акації",
            description="Початковий опис товару.",
            price=Decimal("275.00"),
            image_url="https://example.com/legacy-acacia-honey.jpg",
            image="products/legacy-acacia-honey.jpg",
        )
        product.categories.add(category)
        variant = ProductVariant.objects.create(
            product=product,
            amount=Decimal("1.000"),
            unit="кг",
            price=Decimal("275.00"),
        )
        image = ProductImage.objects.create(
            product=product,
            external_url="https://example.com/acacia-honey.jpg",
            sort_order=0,
            is_primary=True,
        )

        self.parent_category_id = parent_category.pk
        self.category_id = category.pk
        self.product_id = product.pk
        self.variant_id = variant.pk
        self.image_id = image.pk

        executor = MigrationExecutor(connection)
        executor.migrate([self.migrate_to])
        self.apps = executor.loader.project_state([self.migrate_to]).apps

    def tearDown(self):
        # Restore the latest schema so other tests see the expected database.
        executor = MigrationExecutor(connection)
        executor.migrate(executor.loader.graph.leaf_nodes())
        super().tearDown()

    def test_existing_text_is_moved_to_ukrainian_translations(self):
        CatalogLanguage = self.apps.get_model("catalog", "CatalogLanguage")
        CategoryTranslation = self.apps.get_model("catalog", "CategoryTranslation")
        ProductTranslation = self.apps.get_model("catalog", "ProductTranslation")

        uk = CatalogLanguage.objects.get(code="uk")
        category_translation = CategoryTranslation.objects.get(
            category_id=self.category_id,
            language_id=uk.pk,
        )
        product_translation = ProductTranslation.objects.get(
            product_id=self.product_id,
            language_id=uk.pk,
        )

        self.assertEqual(category_translation.name, "Акацієвий мед")
        self.assertEqual(category_translation.description, "Категорія з наявним описом.")
        self.assertEqual(product_translation.name, "Мед з акації")
        self.assertEqual(product_translation.description, "Початковий опис товару.")

    def test_prices_images_variants_and_category_relations_are_preserved(self):
        Product = self.apps.get_model("catalog", "Product")
        ProductVariant = self.apps.get_model("catalog", "ProductVariant")
        ProductImage = self.apps.get_model("catalog", "ProductImage")

        product = Product.objects.get(pk=self.product_id)
        variant = ProductVariant.objects.get(pk=self.variant_id)
        image = ProductImage.objects.get(pk=self.image_id)

        self.assertEqual(product.price, Decimal("275.00"))
        self.assertEqual(product.image_url, "https://example.com/legacy-acacia-honey.jpg")
        self.assertEqual(product.image.name, "products/legacy-acacia-honey.jpg")
        category = self.apps.get_model("catalog", "Category").objects.get(pk=self.category_id)
        self.assertEqual(category.slug, "acacia-honey")
        self.assertEqual(category.parent_id, self.parent_category_id)
        self.assertEqual(
            list(product.categories.values_list("id", flat=True)),
            [self.category_id],
        )
        self.assertEqual(variant.price, Decimal("275.00"))
        self.assertEqual(variant.amount, Decimal("1.000"))
        self.assertEqual(image.external_url, "https://example.com/acacia-honey.jpg")
        self.assertTrue(image.is_primary)
