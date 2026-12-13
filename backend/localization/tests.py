import json
from pathlib import Path
from string import Formatter

from django.test import TestCase
from rest_framework.test import APIClient

from accounts.models import User
from api.serializers import ProductVariantSerializer
from localization.catalog import activate_language, deactivate_language, resolve_language, translate


class JsonCatalogTests(TestCase):
    def test_both_catalogs_are_valid_and_have_the_same_keys(self):
        locale_directory = Path(__file__).resolve().parent / "locales"
        english = json.loads((locale_directory / "en.json").read_text(encoding="utf-8"))
        ukrainian = json.loads((locale_directory / "uk.json").read_text(encoding="utf-8"))

        def flatten(value, prefix=""):
            messages = {}
            for key, item in value.items():
                full_key = f"{prefix}.{key}" if prefix else key
                if isinstance(item, dict):
                    messages.update(flatten(item, full_key))
                else:
                    messages[full_key] = item
            return messages

        english_messages = flatten(english)
        ukrainian_messages = flatten(ukrainian)
        self.assertEqual(set(english_messages), set(ukrainian_messages))

        formatter = Formatter()
        for key, english_message in english_messages.items():
            with self.subTest(key=key):
                english_placeholders = {
                    field_name
                    for _, field_name, _, _ in formatter.parse(english_message)
                    if field_name is not None
                }
                ukrainian_placeholders = {
                    field_name
                    for _, field_name, _, _ in formatter.parse(ukrainian_messages[key])
                    if field_name is not None
                }
                self.assertEqual(english_placeholders, ukrainian_placeholders)

    def test_language_negotiation_supports_region_tags_and_quality_values(self):
        self.assertEqual(resolve_language("uk-UA,uk;q=0.9,en;q=0.8"), "uk")
        self.assertEqual(resolve_language("fr-FR, en-US;q=0.8"), "en")
        self.assertEqual(resolve_language("fr-FR,uk;q=0.9"), "uk")
        self.assertEqual(resolve_language("*"), "en")

    def test_translation_uses_english_fallback_and_interpolates_parameters(self):
        self.assertEqual(translate("catalog.gallery_limit", language="fr"), "A product can have no more than 10 images.")
        self.assertEqual(translate("validation.min_length", language="uk", min_length=3), "У цьому полі має бути щонайменше 3 символів.")


class JsonLocaleApiTests(TestCase):
    def setUp(self):
        self.client = APIClient()

    def test_explicit_language_header_localizes_auth_response(self):
        ukrainian = self.client.get("/api/auth/me/", HTTP_X_LANGUAGE="uk")
        english = self.client.get("/api/auth/me/", HTTP_X_LANGUAGE="en")

        self.assertEqual(ukrainian.status_code, 401)
        self.assertEqual(ukrainian.data["detail"], "Потрібно увійти в систему.")
        self.assertEqual(ukrainian["Content-Language"], "uk")
        self.assertIn("X-Language", ukrainian["Vary"])

        self.assertEqual(english.status_code, 401)
        self.assertEqual(english.data["detail"], "You need to sign in.")
        self.assertEqual(english["Content-Language"], "en")

    def test_browser_language_is_used_when_explicit_language_is_missing(self):
        response = self.client.get(
            "/api/auth/me/",
            HTTP_ACCEPT_LANGUAGE="uk-UA,uk;q=0.9,en;q=0.8",
        )

        self.assertEqual(response.status_code, 401)
        self.assertEqual(response.data["detail"], "Потрібно увійти в систему.")
        self.assertEqual(response["Content-Language"], "uk")

    def test_explicit_language_takes_precedence_over_browser_language(self):
        response = self.client.get(
            "/api/auth/me/",
            HTTP_X_LANGUAGE="en",
            HTTP_ACCEPT_LANGUAGE="uk",
        )

        self.assertEqual(response.data["detail"], "You need to sign in.")
        self.assertEqual(response["Content-Language"], "en")

    def test_unsupported_explicit_language_falls_back_to_english(self):
        response = self.client.get("/api/auth/me/", HTTP_X_LANGUAGE="fr-FR")

        self.assertEqual(response.data["detail"], "You need to sign in.")
        self.assertEqual(response["Content-Language"], "en")

    def test_registration_validation_uses_json_translations(self):
        english = self.client.post("/api/auth/register/", {}, format="json", HTTP_X_LANGUAGE="en")
        ukrainian = self.client.post("/api/auth/register/", {}, format="json", HTTP_X_LANGUAGE="uk")

        self.assertEqual(english.status_code, 400)
        self.assertEqual(english.data["errors"]["username"][0], "Enter a username.")
        self.assertEqual(ukrainian.status_code, 400)
        self.assertEqual(ukrainian.data["errors"]["username"][0], "Вкажіть ім’я користувача.")

    def test_default_drf_permission_errors_are_localized(self):
        response = self.client.get("/api/news/", HTTP_X_LANGUAGE="uk")

        self.assertIn(response.status_code, (401, 403))
        self.assertEqual(
            response.data["detail"],
            "Не надано облікових даних для автентифікації.",
        )


    def test_custom_admin_permission_message_uses_selected_language(self):
        user = User.objects.create_user(
            username="localization-user",
            email="localization-user@example.com",
            password="StrongPass!749",
            loves_bees=True,
        )
        self.client.force_authenticate(user=user)

        english = self.client.post("/api/categories/", {}, format="json", HTTP_X_LANGUAGE="en")
        ukrainian = self.client.post("/api/categories/", {}, format="json", HTTP_X_LANGUAGE="uk")

        self.assertEqual(english.status_code, 403)
        self.assertEqual(english.data["detail"], "This action is available to administrators only.")
        self.assertEqual(ukrainian.status_code, 403)
        self.assertEqual(ukrainian.data["detail"], "Ця дія доступна лише адміністратору.")

    def test_default_decimal_field_validation_is_localized(self):
        token = activate_language("uk")
        try:
            serializer = ProductVariantSerializer(data={"amount": "1.000", "unit": "kg", "price": "0"})
            self.assertFalse(serializer.is_valid())
            self.assertIn("не меншим за", str(serializer.errors["price"][0]))
        finally:
            deactivate_language(token)
