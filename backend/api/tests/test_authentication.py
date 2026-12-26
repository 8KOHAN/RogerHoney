"""AuthenticationApiTests tests."""

from decimal import Decimal
from django.test import TestCase
from rest_framework.test import APIClient
from accounts.models import User
from catalog.models import Product
from .helpers import create_category

class AuthenticationApiTests(TestCase):
    def setUp(self):
        self.client = APIClient()

    def test_api_authentication_errors_follow_accept_language(self):
        csrf_response = self.client.get("/api/auth/csrf/")
        self.assertEqual(csrf_response.status_code, 200, csrf_response.data)

        response = self.client.post(
            "/api/auth/login/",
            {"identifier": "missing-user", "password": "WrongPassword!903"},
            format="json",
            HTTP_ACCEPT_LANGUAGE="en",
            HTTP_X_CSRFTOKEN=csrf_response.data["csrfToken"],
        )

        self.assertEqual(response.status_code, 401)
        self.assertEqual(response.data["detail"], "Invalid sign-in credentials.")

    def test_registration_requires_bee_confirmation(self):
        response = self.client.post("/api/auth/register/", {
            "username": "beefriend",
            "email": "bee@example.com",
            "password": "StrongPass!749",
            "password_confirm": "StrongPass!749",
            "loves_bees": False,
        }, format="json")
        self.assertEqual(response.status_code, 400)
        self.assertFalse(User.objects.filter(username="beefriend").exists())

    def test_registration_creates_only_a_regular_user(self):
        response = self.client.post("/api/auth/register/", {
            "username": "beefriend",
            "email": "bee@example.com",
            "first_name": "Bee",
            "password": "StrongPass!749",
            "password_confirm": "StrongPass!749",
            "loves_bees": True,
            "role": "admin",
        }, format="json")
        self.assertEqual(response.status_code, 201)
        user = User.objects.get(username="beefriend")
        self.assertEqual(user.role, User.Role.USER)
        self.assertTrue(user.loves_bees)
        self.assertTrue(user.check_password("StrongPass!749"))
        self.assertEqual(response.json()["user"]["role"], "user")

    def test_user_can_update_profile_avatar(self):
        user = User.objects.create_user(
            username="profile-user",
            email="profile@example.com",
            password="SafePassword!903",
            loves_bees=True,
        )
        self.client.force_login(user)
        response = self.client.patch(
            "/api/auth/me/",
            {"avatar_background": "ocean", "avatar_letter": "Ж"},
            format="json",
        )
        self.assertEqual(response.status_code, 200)
        user.refresh_from_db()
        self.assertEqual(user.avatar_background, "ocean")
        self.assertEqual(user.avatar_letter, "Ж")

    def test_anonymous_users_can_read_catalog_api(self):
        response = self.client.get("/api/products/")
        self.assertEqual(response.status_code, 200)

    def test_regular_users_cannot_create_products(self):
        category = create_category(name="Мед", slug="med", description="Опис категорії")
        user = User.objects.create_user(
            username="regular-user",
            email="regular@example.com",
            password="SafePassword!903",
            loves_bees=True,
        )
        self.client.force_authenticate(user=user)
        response = self.client.post("/api/products/", {
            "name": "Мед різнотрав'я",
            "description": "Натуральний мед.",
            "price": "250.00",
            "categories": [category.pk],
            "image_url": "",
        }, format="json")
        self.assertEqual(response.status_code, 403)
        self.assertEqual(Product.objects.count(), 0)

    def test_admin_can_create_products(self):
        category = create_category(name="Мед", slug="med", description="Опис категорії")
        admin_user = User.objects.create_superuser(
            username="site-admin",
            email="admin@example.com",
            password="SafePassword!903",
        )
        self.client.force_authenticate(user=admin_user)
        response = self.client.post("/api/products/", {
            "name": "Мед різнотрав'я",
            "description": "Натуральний мед.",
            "price": "250.00",
            "categories": [category.pk],
            "image_url": "",
        }, format="json")
        self.assertEqual(response.status_code, 201)
        product = Product.objects.get(pk=response.data["id"])
        self.assertEqual(product.price, Decimal("250.00"))
        self.assertEqual(list(product.categories.all()), [category])


    def test_admin_can_assign_multiple_categories_to_product(self):
        first = create_category(name="Мед", slug="multi-med", description="")
        second = create_category(name="Подарунки", slug="multi-gifts", description="")
        admin_user = User.objects.create_superuser(
            username="multi-admin",
            email="multi-admin@example.com",
            password="SafePassword!903",
        )
        self.client.force_authenticate(user=admin_user)
        response = self.client.post("/api/products/", {
            "name": "Подарунковий набір",
            "description": "Набір меду.",
            "price": "350.00",
            "categories": [first.pk, second.pk],
        }, format="json")
        self.assertEqual(response.status_code, 201, response.data)
        product = Product.objects.get(pk=response.data["id"])
        self.assertEqual(set(product.categories.values_list("id", flat=True)), {first.pk, second.pk})
        self.assertEqual(set(response.data["category_names"]), {"Мед", "Подарунки"})
