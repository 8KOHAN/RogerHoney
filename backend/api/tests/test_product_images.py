"""ProductImageUploadApiTests tests."""

import tempfile
from io import BytesIO
from pathlib import Path
from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import TestCase, override_settings
from PIL import Image
from rest_framework.test import APIClient
from accounts.models import User
from catalog.models import Product
from .helpers import create_category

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
