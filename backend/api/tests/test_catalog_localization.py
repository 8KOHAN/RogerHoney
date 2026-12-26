"""CatalogLocalizationApiTests tests."""

from decimal import Decimal
from django.test import TestCase
from rest_framework.test import APIClient
from accounts.models import User
from catalog.models import CatalogLanguage, Category, CategoryTranslation, Product, ProductTranslation
from .helpers import create_category, create_product

class CatalogLocalizationApiTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.uk = CatalogLanguage.objects.get(code="uk")
        self.en = CatalogLanguage.objects.get(code="en")
        self.category = create_category(
            name="Мед",
            slug="localized-med",
            description="Мед українською.",
        )
        self.product = create_product(
            name="Мед акацієвий",
            description="Натуральний акацієвий мед.",
            price=Decimal("250.00"),
            categories=(self.category,),
        )

    def make_admin(self):
        admin = User.objects.create_superuser(
            username="localization-admin",
            email="localization-admin@example.com",
            password="SafePassword!903",
        )
        self.client.force_authenticate(user=admin)
        return admin

    def test_public_catalog_uses_requested_translation_and_falls_back_to_default(self):
        english_category = CategoryTranslation.objects.create(
            category=self.category,
            language=self.en,
            name="Honey",
            description="Honey from our apiary.",
        )
        ProductTranslation.objects.create(
            product=self.product,
            language=self.en,
            name="Acacia honey",
            description="Natural acacia honey.",
        )

        response = self.client.get(
            f"/api/products/{self.product.pk}/",
            HTTP_ACCEPT_LANGUAGE="en",
        )
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["name"], "Acacia honey")
        self.assertEqual(response.data["description"], "Natural acacia honey.")
        self.assertEqual(response.data["category_names"], ["Honey"])

        english_category.delete()
        ProductTranslation.objects.filter(product=self.product, language=self.en).delete()
        fallback = self.client.get(
            f"/api/products/{self.product.pk}/",
            HTTP_ACCEPT_LANGUAGE="en",
        )
        self.assertEqual(fallback.status_code, 200)
        self.assertEqual(fallback.data["name"], "Мед акацієвий")
        self.assertEqual(fallback.data["description"], "Натуральний акацієвий мед.")
        self.assertEqual(fallback.data["category_names"], ["Мед"])

    def test_partial_translation_falls_back_per_field(self):
        ProductTranslation.objects.create(
            product=self.product,
            language=self.en,
            name="Acacia honey",
            description="",
        )
        CategoryTranslation.objects.create(
            category=self.category,
            language=self.en,
            name="Honey",
            description="",
        )

        response = self.client.get(
            f"/api/products/{self.product.pk}/",
            HTTP_ACCEPT_LANGUAGE="en",
        )

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["name"], "Acacia honey")
        self.assertEqual(response.data["description"], "Натуральний акацієвий мед.")
        self.assertEqual(response.data["category_names"], ["Honey"])

    def test_unsupported_language_preferences_fall_back_to_english_locale(self):
        ProductTranslation.objects.create(
            product=self.product,
            language=self.en,
            name="Acacia honey",
            description="Natural acacia honey.",
        )

        response = self.client.get(
            f"/api/products/{self.product.pk}/",
            HTTP_ACCEPT_LANGUAGE="fr-CA, de-DE;q=0.9",
        )

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["name"], "Acacia honey")
        self.assertEqual(response.data["description"], "Natural acacia honey.")

    def test_accept_language_quality_and_region_fallback_are_respected(self):
        ProductTranslation.objects.create(
            product=self.product,
            language=self.en,
            name="Acacia honey",
            description="Natural acacia honey.",
        )
        response = self.client.get(
            f"/api/products/{self.product.pk}/",
            HTTP_ACCEPT_LANGUAGE="fr-CA, en-GB;q=0.9, uk;q=0.8",
        )
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["name"], "Acacia honey")

        preferred_uk = self.client.get(
            f"/api/products/{self.product.pk}/",
            HTTP_ACCEPT_LANGUAGE="uk;q=1, en;q=0.5",
        )
        self.assertEqual(preferred_uk.data["name"], "Мед акацієвий")

    def test_admin_can_create_and_update_individual_translations(self):
        self.make_admin()
        response = self.client.post(
            "/api/products/",
            {
                "translations": [
                    {"language": "uk", "name": "Мед з акації", "description": "Український опис."},
                    {"language": "en", "name": "Acacia honey", "description": "English description."},
                ],
                "price": "270.00",
                "categories": [self.category.pk],
            },
            format="json",
        )
        self.assertEqual(response.status_code, 201, response.data)
        product = Product.objects.get(pk=response.data["id"])
        self.assertEqual(product.price, Decimal("270.00"))
        self.assertEqual(product.translations.count(), 2)
        self.assertEqual(response.data["name"], "Acacia honey")

        updated = self.client.patch(
            f"/api/products/{product.pk}/",
            {
                "translations": [
                    {"language": "en", "name": "Premium acacia honey", "description": "Updated English description."}
                ]
            },
            format="json",
        )
        self.assertEqual(updated.status_code, 200, updated.data)
        translations = {item["language"]: item for item in updated.data["translations"]}
        self.assertEqual(translations["uk"]["name"], "Мед з акації")
        self.assertEqual(translations["en"]["name"], "Premium acacia honey")
        self.assertEqual(translations["en"]["description"], "Updated English description.")
        product.refresh_from_db()
        self.assertEqual(product.price, Decimal("270.00"))

    def test_admin_can_remove_optional_translations_individually(self):
        self.make_admin()
        ProductTranslation.objects.create(
            product=self.product,
            language=self.en,
            name="Acacia honey",
            description="English description.",
        )
        CategoryTranslation.objects.create(
            category=self.category,
            language=self.en,
            name="Honey",
            description="",
        )

        product_response = self.client.patch(
            f"/api/products/{self.product.pk}/",
            {"translations": [{"language": "en", "delete": True}]},
            format="json",
        )
        self.assertEqual(product_response.status_code, 200, product_response.data)
        self.assertFalse(ProductTranslation.objects.filter(product=self.product, language=self.en).exists())

        category_response = self.client.patch(
            f"/api/categories/{self.category.pk}/",
            {"translations": [{"language": "en", "delete": True}]},
            format="json",
        )
        self.assertEqual(category_response.status_code, 200, category_response.data)
        self.assertFalse(CategoryTranslation.objects.filter(category=self.category, language=self.en).exists())

    def test_default_translation_cannot_be_removed_from_nested_translation_editor(self):
        self.make_admin()
        response = self.client.patch(
            f"/api/products/{self.product.pk}/",
            {"translations": [{"language": "uk", "delete": True}]},
            format="json",
        )
        self.assertEqual(response.status_code, 400)
        self.assertTrue(ProductTranslation.objects.filter(product=self.product, language=self.uk).exists())

    def test_default_product_translation_requires_a_non_empty_description(self):
        self.make_admin()
        response = self.client.post(
            "/api/products/",
            {
                "translations": [
                    {"language": "uk", "name": "Мед з акації", "description": "   "},
                ],
                "price": "260.00",
                "categories": [self.category.pk],
            },
            format="json",
        )

        self.assertEqual(response.status_code, 400)
        self.assertFalse(Product.objects.filter(price=Decimal("260.00")).exists())

    def test_legacy_product_contract_rejects_a_whitespace_only_description(self):
        self.make_admin()
        response = self.client.post(
            "/api/products/",
            {
                "name": "Мед з акації",
                "description": "   ",
                "price": "260.00",
                "categories": [self.category.pk],
            },
            format="json",
        )

        self.assertEqual(response.status_code, 400)
        self.assertFalse(Product.objects.filter(price=Decimal("260.00")).exists())

    def test_admin_can_create_a_category_with_multiple_translations(self):
        self.make_admin()
        response = self.client.post(
            "/api/categories/",
            {
                "slug": "acacia-honey-category",
                "translations": [
                    {"language": "uk", "name": "Акацієвий мед", "description": "Мед із акації."},
                    {"language": "en", "name": "Acacia honey", "description": "Honey from acacia."},
                ],
            },
            format="json",
        )

        self.assertEqual(response.status_code, 201, response.data)
        category = Category.objects.get(pk=response.data["id"])
        self.assertEqual(category.get_translation("uk").name, "Акацієвий мед")
        self.assertEqual(category.get_translation("en").name, "Acacia honey")
        self.assertEqual(response.data["name"], "Acacia honey")
        self.assertEqual(len(response.data["translations"]), 2)
        self.assertNotIn("description", response.data)
        self.assertTrue(all("description" not in item for item in response.data["translations"]))

    def test_legacy_name_fields_always_write_default_language(self):
        self.make_admin()
        response = self.client.post(
            "/api/products/",
            {
                "name": "Мед за старим контрактом",
                "description": "Сумісність зі старим клієнтом.",
                "price": "260.00",
                "categories": [self.category.pk],
            },
            format="json",
            HTTP_ACCEPT_LANGUAGE="en",
        )
        self.assertEqual(response.status_code, 201, response.data)
        product = Product.objects.get(pk=response.data["id"])
        self.assertEqual(product.get_translation("uk").name, "Мед за старим контрактом")
        self.assertIsNone(product.translations.filter(language=self.en).first())

    def test_admin_can_add_a_language_and_translate_existing_catalog_entries(self):
        self.make_admin()
        created_language = self.client.post(
            "/api/catalog-languages/",
            {"code": "PL", "name": "Polish", "native_name": "Polski", "sort_order": 2},
            format="json",
        )
        self.assertEqual(created_language.status_code, 201, created_language.data)
        self.assertEqual(created_language.data["code"], "pl")
        self.assertFalse(created_language.data["is_default"])

        updated_product = self.client.patch(
            f"/api/products/{self.product.pk}/",
            {"translations": [{"language": "pl", "name": "Miód akacjowy", "description": "Naturalny miód akacjowy."}]},
            format="json",
        )
        self.assertEqual(updated_product.status_code, 200, updated_product.data)

        updated_category = self.client.patch(
            f"/api/categories/{self.category.pk}/",
            {"translations": [{"language": "pl", "name": "Miód", "description": "Miód z pasieki."}]},
            format="json",
        )
        self.assertEqual(updated_category.status_code, 200, updated_category.data)

        localized_product = self.client.get(
            f"/api/products/{self.product.pk}/",
            HTTP_ACCEPT_LANGUAGE="pl",
        )
        self.assertEqual(localized_product.data["name"], "Miód akacjowy")
        self.assertEqual(localized_product.data["category_names"], ["Miód"])

        deletion = self.client.delete(f"/api/catalog-languages/{created_language.data['id']}/")
        self.assertEqual(deletion.status_code, 409)
        inactive = self.client.patch(
            f"/api/catalog-languages/{created_language.data['id']}/",
            {"is_active": False},
            format="json",
        )
        self.assertEqual(inactive.status_code, 200, inactive.data)
        public_client = APIClient()
        public_languages = public_client.get("/api/catalog-languages/")
        self.assertEqual(public_languages.status_code, 200, public_languages.data)
        self.assertNotIn("pl", {item["code"] for item in public_languages.data})

    def test_default_language_and_default_translation_cannot_be_removed(self):
        admin = self.make_admin()
        response = self.client.delete(f"/api/catalog-languages/{self.uk.pk}/")
        self.assertEqual(response.status_code, 409)

        response = self.client.delete(
            f"/api/products/{self.product.pk}/translations/uk/"
        )
        self.assertEqual(response.status_code, 409)
        self.assertTrue(ProductTranslation.objects.filter(product=self.product, language=self.uk).exists())

    def test_catalog_languages_are_publicly_readable_but_admin_only_writable(self):
        languages = self.client.get("/api/catalog-languages/")
        self.assertEqual(languages.status_code, 200)
        self.assertEqual({item["code"] for item in languages.data}, {"uk", "en"})

        denied = self.client.post(
            "/api/catalog-languages/",
            {"code": "de", "name": "German", "native_name": "Deutsch"},
            format="json",
        )
        self.assertEqual(denied.status_code, 403)

    def test_application_languages_cannot_be_deactivated_or_deleted(self):
        self.make_admin()
        english = self.client.get("/api/catalog-languages/").data
        english_id = next(item["id"] for item in english if item["code"] == "en")

        deactivation = self.client.patch(
            f"/api/catalog-languages/{english_id}/",
            {"is_active": False},
            format="json",
        )
        self.assertEqual(deactivation.status_code, 400)

        deletion = self.client.delete(f"/api/catalog-languages/{english_id}/")
        self.assertEqual(deletion.status_code, 409)

    def test_new_language_defaults_to_the_end_of_the_language_list(self):
        self.make_admin()
        created = self.client.post(
            "/api/catalog-languages/",
            {"code": "de", "name": "German", "native_name": "Deutsch"},
            format="json",
        )
        self.assertEqual(created.status_code, 201, created.data)
        self.assertEqual(created.data["sort_order"], 2)
        self.assertFalse(created.data["is_required"])
