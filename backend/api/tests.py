import tempfile
from decimal import Decimal
from io import BytesIO
from pathlib import Path

from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import TestCase, override_settings
from PIL import Image
from rest_framework.test import APIClient

from accounts.models import User
from catalog.models import Category, Product


class AuthenticationApiTests(TestCase):
    def setUp(self):
        self.client = APIClient()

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

    def test_anonymous_users_cannot_read_catalog_api(self):
        response = self.client.get("/api/products/")
        self.assertIn(response.status_code, (401, 403))

    def test_regular_users_cannot_create_products(self):
        category = Category.objects.create(name="Мед", slug="med", description="Опис категорії")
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
        category = Category.objects.create(name="Мед", slug="med", description="Опис категорії")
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
        product = Product.objects.get(name="Мед різнотрав'я")
        self.assertEqual(product.price, Decimal("250.00"))
        self.assertEqual(list(product.categories.all()), [category])


    def test_admin_can_assign_multiple_categories_to_product(self):
        first = Category.objects.create(name="Мед", slug="multi-med", description="")
        second = Category.objects.create(name="Подарунки", slug="multi-gifts", description="")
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
        product = Product.objects.get(name="Подарунковий набір")
        self.assertEqual(set(product.categories.values_list("id", flat=True)), {first.pk, second.pk})
        self.assertEqual(set(response.data["category_names"]), {"Мед", "Подарунки"})


class ProductCommentApiTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.category = Category.objects.create(name="Мед", slug="med-comments", description="")
        self.product = Product.objects.create(
            name="Мед акацієвий",
            description="Натуральний мед.",
            price=Decimal("250.00"),
        )
        self.product.categories.add(self.category)
        self.user = User.objects.create_user(
            username="commenter",
            email="commenter@example.com",
            password="SafePassword!903",
            loves_bees=True,
        )

    def test_authenticated_user_can_create_and_read_product_comment(self):
        self.client.force_authenticate(user=self.user)
        created = self.client.post(
            f"/api/products/{self.product.pk}/comments/",
            {"text": "Дуже смачний мед!"},
            format="json",
        )
        self.assertEqual(created.status_code, 201)
        self.assertEqual(created.data["author_name"], "commenter")
        listed = self.client.get(f"/api/products/{self.product.pk}/comments/")
        self.assertEqual(listed.status_code, 200)
        self.assertEqual(len(listed.data), 1)

    def test_blocked_user_cannot_create_comment(self):
        self.user.can_comment = False
        self.user.save(update_fields=("can_comment",))
        self.client.force_authenticate(user=self.user)
        response = self.client.post(
            f"/api/products/{self.product.pk}/comments/",
            {"text": "Коментар"},
            format="json",
        )
        self.assertEqual(response.status_code, 403)

    def test_admin_can_filter_comments_by_category_and_its_subcategories(self):
        child_category = Category.objects.create(
            name="Акацієвий",
            slug="acacia-comments-child",
            description="",
            parent=self.category,
        )
        other_category = Category.objects.create(
            name="Прополіс",
            slug="propolis-comments-other",
            description="",
        )
        child_product = Product.objects.create(
            name="Мед у стільниках",
            description="Стільниковий мед.",
            price=Decimal("300.00"),
        )
        child_product.categories.add(child_category)
        other_product = Product.objects.create(
            name="Прополіс",
            description="Продукт бджільництва.",
            price=Decimal("180.00"),
        )
        other_product.categories.add(other_category)

        root_comment = self.product.comments.create(author=self.user, text="Коментар до меду")
        child_comment = child_product.comments.create(author=self.user, text="Коментар до підкатегорії")
        other_comment = other_product.comments.create(author=self.user, text="Коментар до прополісу")
        admin = User.objects.create_superuser(
            username="category-moderator",
            email="category-moderator@example.com",
            password="SafePassword!903",
        )
        self.client.force_authenticate(user=admin)

        root_results = self.client.get("/api/comments/", {"category": self.category.pk})
        self.assertEqual(root_results.status_code, 200)
        self.assertEqual(
            {item["id"] for item in root_results.data},
            {root_comment.pk, child_comment.pk},
        )

        child_results = self.client.get("/api/comments/", {"category": child_category.pk})
        self.assertEqual(child_results.status_code, 200)
        self.assertEqual([item["id"] for item in child_results.data], [child_comment.pk])
        self.assertNotIn(other_comment.pk, {item["id"] for item in root_results.data})

    def test_admin_comment_filter_rejects_unknown_category(self):
        admin = User.objects.create_superuser(
            username="invalid-filter-admin",
            email="invalid-filter-admin@example.com",
            password="SafePassword!903",
        )
        self.client.force_authenticate(user=admin)
        response = self.client.get("/api/comments/", {"category": "not-a-number"})
        self.assertEqual(response.status_code, 400)

    def test_comment_author_can_edit_and_delete_own_comment(self):
        comment = self.product.comments.create(author=self.user, text="Початковий текст")
        self.client.force_authenticate(user=self.user)

        updated = self.client.patch(
            f"/api/comments/{comment.pk}/",
            {"text": "Оновлений текст коментаря"},
            format="json",
        )
        self.assertEqual(updated.status_code, 200, updated.data)
        self.assertEqual(updated.data["text"], "Оновлений текст коментаря")

        deleted = self.client.delete(f"/api/comments/{comment.pk}/")
        self.assertEqual(deleted.status_code, 204)
        self.assertFalse(self.product.comments.exists())

    def test_another_user_cannot_edit_or_delete_comment(self):
        comment = self.product.comments.create(author=self.user, text="Коментар автора")
        other_user = User.objects.create_user(
            username="another-commenter",
            email="another-commenter@example.com",
            password="SafePassword!903",
            loves_bees=True,
        )
        self.client.force_authenticate(user=other_user)

        updated = self.client.patch(
            f"/api/comments/{comment.pk}/",
            {"text": "Спроба змінити чужий коментар"},
            format="json",
        )
        self.assertEqual(updated.status_code, 403)

        deleted = self.client.delete(f"/api/comments/{comment.pk}/")
        self.assertEqual(deleted.status_code, 403)
        comment.refresh_from_db()
        self.assertEqual(comment.text, "Коментар автора")

    def test_admin_can_edit_any_comment(self):
        comment = self.product.comments.create(author=self.user, text="Коментар користувача")
        admin = User.objects.create_superuser(
            username="comment-editor-admin",
            email="comment-editor-admin@example.com",
            password="SafePassword!903",
        )
        self.client.force_authenticate(user=admin)

        updated = self.client.patch(
            f"/api/comments/{comment.pk}/",
            {"text": "Відредаговано адміністратором"},
            format="json",
        )
        self.assertEqual(updated.status_code, 200, updated.data)
        self.assertEqual(updated.data["text"], "Відредаговано адміністратором")

    def test_admin_can_delete_comment_and_block_user(self):
        comment = self.product.comments.create(author=self.user, text="Тестовий коментар")
        admin = User.objects.create_superuser(
            username="moderator",
            email="moderator@example.com",
            password="SafePassword!903",
        )
        self.client.force_authenticate(user=admin)
        blocked = self.client.patch(
            f"/api/comment-users/{self.user.pk}/comment-permission/",
            {"can_comment": False},
            format="json",
        )
        self.assertEqual(blocked.status_code, 200)
        self.user.refresh_from_db()
        self.assertFalse(self.user.can_comment)
        deleted = self.client.delete(f"/api/comments/{comment.pk}/")
        self.assertEqual(deleted.status_code, 204)
        self.assertFalse(self.product.comments.exists())



class ProductImageUploadApiTests(TestCase):
    def setUp(self):
        self.media_directory = tempfile.TemporaryDirectory()
        self.settings_override = override_settings(MEDIA_ROOT=self.media_directory.name)
        self.settings_override.enable()
        self.addCleanup(self.media_directory.cleanup)
        self.addCleanup(self.settings_override.disable)

        self.client = APIClient()
        self.category = Category.objects.create(
            name="Мед",
            slug="med-image-upload",
            description="Опис категорії",
        )
        admin_user = User.objects.create_superuser(
            username="image-admin",
            email="image-admin@example.com",
            password="SafePassword!903",
        )
        self.client.force_authenticate(user=admin_user)

    @staticmethod
    def make_png_upload():
        content = BytesIO()
        Image.new("RGB", (2, 2), color=(222, 165, 55)).save(content, format="PNG")
        content.seek(0)
        return SimpleUploadedFile("honey.png", content.read(), content_type="image/png")

    def test_admin_can_upload_and_remove_a_product_image(self):
        response = self.client.post(
            "/api/products/",
            {
                "name": "Мед із зображенням",
                "description": "Тестове зображення товару.",
                "price": "250.00",
                "categories": f"[{self.category.pk}]",
                "image": self.make_png_upload(),
            },
            format="multipart",
        )

        self.assertEqual(response.status_code, 201, response.data)
        product = Product.objects.get(pk=response.data["id"])
        self.assertTrue(product.image.name.startswith("products/"))
        stored_image_path = Path(product.image.path)
        self.assertTrue(stored_image_path.is_file())
        self.assertIn("/media/products/", response.data["image_url"])

        clear_response = self.client.patch(
            f"/api/products/{product.pk}/",
            {"clear_image": "true"},
            format="multipart",
        )

        self.assertEqual(clear_response.status_code, 200, clear_response.data)
        product.refresh_from_db()
        self.assertFalse(product.image)
        self.assertFalse(stored_image_path.exists())
        self.assertEqual(clear_response.data["image_url"], "")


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
