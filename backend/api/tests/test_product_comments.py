"""ProductCommentApiTests tests."""

from decimal import Decimal
from django.test import TestCase
from rest_framework.test import APIClient
from accounts.models import User
from .helpers import create_category, create_product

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
