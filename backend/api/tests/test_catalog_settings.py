"""CatalogSettingsApiTests tests."""

from django.test import TestCase
from rest_framework.test import APIClient
from accounts.models import User

class CatalogSettingsApiTests(TestCase):
    def setUp(self):
        self.client = APIClient()

    def test_public_can_read_default_catalog_page_size(self):
        response = self.client.get("/api/catalog-settings/")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["products_per_page"], 12)

    def test_admin_can_update_catalog_page_size(self):
        admin = User.objects.create_superuser(
            username="catalog-settings-admin",
            email="catalog-settings-admin@example.com",
            password="SafePassword!903",
        )
        self.client.force_authenticate(user=admin)
        response = self.client.patch(
            "/api/catalog-settings/",
            {"products_per_page": 24},
            format="json",
        )
        self.assertEqual(response.status_code, 200, response.data)
        self.assertEqual(response.data["products_per_page"], 24)

    def test_regular_user_cannot_update_catalog_page_size(self):
        user = User.objects.create_user(
            username="catalog-settings-user",
            email="catalog-settings-user@example.com",
            password="SafePassword!903",
            loves_bees=True,
        )
        self.client.force_authenticate(user=user)
        response = self.client.patch(
            "/api/catalog-settings/",
            {"products_per_page": 24},
            format="json",
        )
        self.assertEqual(response.status_code, 403)

    def test_catalog_page_size_is_validated(self):
        admin = User.objects.create_superuser(
            username="catalog-settings-validator",
            email="catalog-settings-validator@example.com",
            password="SafePassword!903",
        )
        self.client.force_authenticate(user=admin)
        response = self.client.patch(
            "/api/catalog-settings/",
            {"products_per_page": 1000},
            format="json",
        )
        self.assertEqual(response.status_code, 400)
