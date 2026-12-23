"""JsonLocaleApiTests tests."""

from django.test import TestCase
from rest_framework.test import APIClient
from accounts.models import User
from api.serializers import ProductVariantSerializer
from localization.catalog import activate_language, deactivate_language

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
        response = self.client.post("/api/complaints/", {}, format="json", HTTP_X_LANGUAGE="uk")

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
