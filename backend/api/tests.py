import tempfile
from decimal import Decimal
from io import BytesIO
from pathlib import Path

from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import TestCase, override_settings
from PIL import Image
from rest_framework.test import APIClient

from accounts.models import User
from catalog.models import (
    CatalogLanguage,
    Category,
    CategoryTranslation,
    Product,
    ProductTranslation,
)


def create_category(name, slug, description="", parent=None):
    category = Category.objects.create(slug=slug, parent=parent)
    language = CatalogLanguage.objects.get(code="uk")
    CategoryTranslation.objects.create(
        category=category,
        language=language,
        name=name,
        description=description,
    )
    return category


def create_product(name, description, price, *, categories=()):
    product = Product.objects.create(price=price)
    language = CatalogLanguage.objects.get(code="uk")
    ProductTranslation.objects.create(
        product=product,
        language=language,
        name=name,
        description=description,
    )
    if categories:
        product.categories.set(categories)
    return product


class AuthenticationApiTests(TestCase):
    def setUp(self):
        self.client = APIClient()

    def test_api_authentication_errors_follow_accept_language(self):
        response = self.client.post(
            "/api/auth/login/",
            {"identifier": "missing-user", "password": "WrongPassword!903"},
            format="json",
            HTTP_ACCEPT_LANGUAGE="en",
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


class ProductCommentApiTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.category = create_category(name="Мед", slug="med-comments", description="")
        self.product = create_product(
            name="Мед акацієвий",
            description="Натуральний мед.",
            price=Decimal("250.00"),
            categories=(self.category,),
        )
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
        child_category = create_category(
            name="Акацієвий",
            slug="acacia-comments-child",
            description="",
            parent=self.category,
        )
        other_category = create_category(
            name="Прополіс",
            slug="propolis-comments-other",
            description="",
        )
        child_product = create_product(
            name="Мед у стільниках",
            description="Стільниковий мед.",
            price=Decimal("300.00"),
            categories=(child_category,),
        )
        other_product = create_product(
            name="Прополіс",
            description="Продукт бджільництва.",
            price=Decimal("180.00"),
            categories=(other_category,),
        )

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
        self.category = create_category(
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
        public_languages = self.client.get("/api/catalog-languages/")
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
