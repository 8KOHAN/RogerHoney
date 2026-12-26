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

    def test_comments_can_be_read_anonymously_but_creation_requires_authentication(self):
        self.product.comments.create(author=self.user, text="Публічний коментар")
        url = f"/api/products/{self.product.pk}/comments/"

        listed = self.client.get(url)
        self.assertEqual(listed.status_code, 200, listed.data)
        self.assertEqual(listed.data["count"], 1)

        created = self.client.post(url, {"text": "Коментар без авторизації"}, format="json")
        self.assertEqual(created.status_code, 403, created.data)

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
        self.assertEqual(listed.data["count"], 1)
        self.assertEqual(len(listed.data["results"]), 1)

    def test_authenticated_user_can_reply_to_comment(self):
        self.client.force_authenticate(user=self.user)
        parent_response = self.client.post(
            f"/api/products/{self.product.pk}/comments/",
            {"text": "Основний коментар"},
            format="json",
        )
        self.assertEqual(parent_response.status_code, 201, parent_response.data)

        reply_response = self.client.post(
            f"/api/products/{self.product.pk}/comments/",
            {"text": "Відповідь на коментар", "parent_id": parent_response.data["id"]},
            format="json",
        )
        self.assertEqual(reply_response.status_code, 201, reply_response.data)
        self.assertEqual(reply_response.data["parent_id"], parent_response.data["id"])
        self.assertEqual(reply_response.data["author_role"], User.Role.USER)
        self.assertTrue(reply_response.data["author_can_comment"])

        listed = self.client.get(f"/api/products/{self.product.pk}/comments/")
        self.assertEqual(listed.status_code, 200)
        self.assertEqual(listed.data["count"], 1)
        self.assertEqual(len(listed.data["results"]), 1)
        self.assertEqual(listed.data["results"][0]["reply_count"], 1)

        replies = self.client.get(
            f"/api/products/{self.product.pk}/comments/",
            {"parent_id": parent_response.data["id"]},
        )
        self.assertEqual(replies.status_code, 200)
        self.assertEqual(replies.data["count"], 1)
        self.assertEqual(replies.data["results"][0]["id"], reply_response.data["id"])


    def test_reply_count_includes_all_nested_descendants(self):
        root = self.product.comments.create(author=self.user, text="Початковий коментар")
        reply = self.product.comments.create(author=self.user, parent=root, text="Відповідь першого рівня")
        nested_reply = self.product.comments.create(
            author=self.user,
            parent=reply,
            text="Відповідь другого рівня",
        )
        self.product.comments.create(
            author=self.user,
            parent=nested_reply,
            text="Відповідь третього рівня",
        )

        root_page = self.client.get(f"/api/products/{self.product.pk}/comments/")
        self.assertEqual(root_page.status_code, 200)
        self.assertEqual(root_page.data["results"][0]["id"], root.pk)
        self.assertEqual(root_page.data["results"][0]["reply_count"], 3)

        first_level_page = self.client.get(
            f"/api/products/{self.product.pk}/comments/",
            {"parent_id": root.pk},
        )
        self.assertEqual(first_level_page.status_code, 200)
        self.assertEqual(first_level_page.data["results"][0]["reply_count"], 2)

        second_level_page = self.client.get(
            f"/api/products/{self.product.pk}/comments/",
            {"parent_id": reply.pk},
        )
        self.assertEqual(second_level_page.status_code, 200)
        self.assertEqual(second_level_page.data["results"][0]["reply_count"], 1)

    def test_product_comments_are_paginated_and_replies_are_requested_separately(self):
        parent = self.product.comments.create(author=self.user, text="Кореневий коментар")
        for index in range(25):
            self.product.comments.create(author=self.user, text=f"Коментар {index}")
        for index in range(12):
            self.product.comments.create(author=self.user, parent=parent, text=f"Відповідь {index}")

        first_page = self.client.get(f"/api/products/{self.product.pk}/comments/")
        self.assertEqual(first_page.status_code, 200)
        self.assertEqual(first_page.data["count"], 26)
        self.assertEqual(first_page.data["total_count"], 38)
        self.assertEqual(len(first_page.data["results"]), 20)
        self.assertIsNotNone(first_page.data["next"])

        replies_page = self.client.get(
            f"/api/products/{self.product.pk}/comments/",
            {"parent_id": parent.pk, "page_size": 10},
        )
        self.assertEqual(replies_page.status_code, 200)
        self.assertEqual(replies_page.data["count"], 12)
        self.assertEqual(len(replies_page.data["results"]), 10)
        self.assertIsNotNone(replies_page.data["next"])


    def test_comment_thread_is_limited_to_four_levels(self):
        self.client.force_authenticate(user=self.user)
        url = f"/api/products/{self.product.pk}/comments/"
        parent_id = None

        # Level 1 is the root comment; three nested replies bring the thread to level 4.
        for level in range(4):
            payload = {"text": f"Comment level {level + 1}"}
            if parent_id is not None:
                payload["parent_id"] = parent_id

            response = self.client.post(url, payload, format="json")
            self.assertEqual(response.status_code, 201, response.data)
            parent_id = response.data["id"]

        too_deep_response = self.client.post(
            url,
            {"text": "Fifth level must be rejected", "parent_id": parent_id},
            format="json",
        )
        self.assertEqual(too_deep_response.status_code, 400, too_deep_response.data)
        self.assertIn("parent_id", too_deep_response.data)
        self.assertEqual(self.product.comments.count(), 4)


    def test_reply_cannot_target_a_comment_from_another_product(self):
        other_product = create_product(
            name="Інший мед",
            description="Інший продукт.",
            price=Decimal("190.00"),
            categories=(self.category,),
        )
        foreign_parent = other_product.comments.create(author=self.user, text="Коментар до іншого товару")
        self.client.force_authenticate(user=self.user)

        response = self.client.post(
            f"/api/products/{self.product.pk}/comments/",
            {"text": "Некоректна відповідь", "parent_id": foreign_parent.pk},
            format="json",
        )

        self.assertEqual(response.status_code, 400, response.data)
        self.assertFalse(self.product.comments.exists())

    def test_blocked_user_cannot_create_comment_or_reply(self):
        parent = self.product.comments.create(author=self.user, text="Коментар до блокування")
        self.user.can_comment = False
        self.user.save(update_fields=("can_comment",))
        self.client.force_authenticate(user=self.user)

        response = self.client.post(
            f"/api/products/{self.product.pk}/comments/",
            {"text": "Коментар"},
            format="json",
        )
        self.assertEqual(response.status_code, 403)

        reply_response = self.client.post(
            f"/api/products/{self.product.pk}/comments/",
            {"text": "Відповідь після блокування", "parent_id": parent.pk},
            format="json",
        )
        self.assertEqual(reply_response.status_code, 403)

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

    def test_deleting_a_parent_comment_preserves_replies(self):
        parent = self.product.comments.create(author=self.user, text="Коментар, на який відповіли")
        reply_author = User.objects.create_user(
            username="reply-author",
            email="reply-author@example.com",
            password="SafePassword!903",
            loves_bees=True,
        )
        reply = self.product.comments.create(
            author=reply_author,
            parent=parent,
            text="Відповідь іншого користувача",
        )
        self.client.force_authenticate(user=self.user)

        response = self.client.delete(f"/api/comments/{parent.pk}/")

        self.assertEqual(response.status_code, 204)
        reply.refresh_from_db()
        self.assertIsNone(reply.parent_id)
        self.assertTrue(self.product.comments.filter(pk=reply.pk).exists())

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
        listed = self.client.get(f"/api/products/{self.product.pk}/comments/")
        self.assertEqual(listed.status_code, 200)
        self.assertFalse(listed.data["results"][0]["author_can_comment"])
        allowed = self.client.patch(
            f"/api/comment-users/{self.user.pk}/comment-permission/",
            {"can_comment": True},
            format="json",
        )
        self.assertEqual(allowed.status_code, 200, allowed.data)
        self.assertTrue(allowed.data["can_comment"])
        deleted = self.client.delete(f"/api/comments/{comment.pk}/")
        self.assertEqual(deleted.status_code, 204)
        self.assertFalse(self.product.comments.exists())
