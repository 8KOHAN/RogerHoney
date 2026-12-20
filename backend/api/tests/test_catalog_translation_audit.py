"""Tests for the administrator-only catalog translation audit endpoint."""

from decimal import Decimal

from django.test import TestCase
from rest_framework.test import APIClient

from accounts.models import User
from catalog.models import (
    CatalogLanguage,
    CategoryTranslation,
    ProductTranslation,
)
from .helpers import create_category, create_product


class CatalogTranslationAuditApiTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.uk = CatalogLanguage.objects.get(code="uk")
        self.en = CatalogLanguage.objects.get(code="en")
        self.category = create_category(
            name="Акацієвий мед",
            slug="translation-audit-acacia-honey",
            description="Категорія для перевірки перекладів.",
        )
        self.product = create_product(
            name="Мед з акації",
            description="Опис українською мовою.",
            price=Decimal("250.00"),
            categories=(self.category,),
        )

    def make_admin(self):
        admin = User.objects.create_superuser(
            username="translation-audit-admin",
            email="translation-audit-admin@example.com",
            password="SafePassword!903",
        )
        self.client.force_authenticate(user=admin)
        return admin

    def test_endpoint_requires_an_administrator(self):
        user = User.objects.create_user(
            username="translation-audit-user",
            email="translation-audit-user@example.com",
            password="SafePassword!903",
        )
        self.client.force_authenticate(user=user)

        response = self.client.get("/api/catalog-translation-audit/")

        self.assertEqual(response.status_code, 403)

    def test_report_lists_missing_product_fields_and_category_names(self):
        self.make_admin()

        response = self.client.get("/api/catalog-translation-audit/")

        self.assertEqual(response.status_code, 200, response.data)
        self.assertEqual(response.data["summary"]["products_count"], 1)
        self.assertEqual(response.data["summary"]["categories_count"], 1)
        self.assertEqual(response.data["summary"]["languages_count"], 2)
        self.assertEqual(response.data["summary"]["required_fields"], 6)
        self.assertEqual(response.data["summary"]["missing_fields"], 3)
        self.assertEqual(response.data["summary"]["incomplete_translations"], 2)

        items = {
            (item["entity_type"], item["entity_id"], item["language_code"]): item
            for item in response.data["items"]
        }
        product_item = items[("product", self.product.pk, "en")]
        self.assertEqual(product_item["entity_name"], "Мед з акації")
        self.assertEqual(product_item["missing_fields"], ["name", "description"])
        self.assertFalse(product_item["translation_exists"])

        category_item = items[("category", self.category.pk, "en")]
        self.assertEqual(category_item["entity_name"], "Акацієвий мед")
        self.assertEqual(category_item["slug"], "translation-audit-acacia-honey")
        self.assertEqual(category_item["missing_fields"], ["name"])

        english_summary = next(
            item for item in response.data["languages"] if item["code"] == "en"
        )
        self.assertEqual(english_summary["missing_product_names"], 1)
        self.assertEqual(english_summary["missing_product_descriptions"], 1)
        self.assertEqual(english_summary["missing_category_names"], 1)
        self.assertEqual(english_summary["completion_percentage"], 0)
        self.assertEqual(response.data["summary"]["completion_percentage"], 50)

    def test_existing_product_translation_with_empty_description_is_partial(self):
        self.make_admin()
        ProductTranslation.objects.create(
            product=self.product,
            language=self.en,
            name="Acacia honey",
            description="   ",
        )
        CategoryTranslation.objects.create(
            category=self.category,
            language=self.en,
            name="Acacia honey",
            description="",
        )

        response = self.client.get("/api/catalog-translation-audit/")

        self.assertEqual(response.status_code, 200, response.data)
        self.assertEqual(response.data["summary"]["missing_product_names"], 0)
        self.assertEqual(response.data["summary"]["missing_product_descriptions"], 1)
        self.assertEqual(response.data["summary"]["missing_category_names"], 0)
        item = next(
            item for item in response.data["items"]
            if item["entity_type"] == "product" and item["language_code"] == "en"
        )
        self.assertTrue(item["translation_exists"])
        self.assertEqual(item["missing_fields"], ["description"])

    def test_inactive_optional_languages_are_not_part_of_the_required_audit(self):
        self.make_admin()
        CatalogLanguage.objects.create(
            code="fr",
            name="French",
            native_name="Français",
            is_active=False,
            sort_order=2,
        )

        response = self.client.get("/api/catalog-translation-audit/")

        self.assertEqual(response.status_code, 200, response.data)
        self.assertEqual(
            {language["code"] for language in response.data["languages"]},
            {"uk", "en"},
        )
