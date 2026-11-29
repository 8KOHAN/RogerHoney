from django.test import TestCase
from django.urls import reverse

from .models import Complaint


class ComplaintFormTests(TestCase):
    def test_complaint_page_renders_form(self):
        response = self.client.get(reverse("complaint"))

        self.assertEqual(response.status_code, 200)
        self.assertContains(response, "Форма")
        self.assertContains(response, "Надіслати скаргу")

    def test_valid_complaint_is_saved_and_redirected(self):
        response = self.client.post(
            reverse("complaint"),
            {
                "full_name": "Олена Коваленко",
                "email": "olena@example.com",
                "phone": "+380501234567",
                "topic": Complaint.Topic.PRODUCT_QUALITY,
                "order_number": "RH-1024",
                "message": "Отриманий продукт пошкоджено під час доставки.",
            },
        )

        self.assertRedirects(response, reverse("complaint"))
        complaint = Complaint.objects.get(email="olena@example.com")
        self.assertEqual(complaint.status, Complaint.Status.NEW)
        self.assertEqual(complaint.topic, Complaint.Topic.PRODUCT_QUALITY)

    def test_short_complaint_message_is_rejected(self):
        response = self.client.post(
            reverse("complaint"),
            {
                "full_name": "Олена",
                "email": "olena@example.com",
                "topic": Complaint.Topic.OTHER,
                "message": "Погано",
            },
        )

        self.assertEqual(response.status_code, 200)
        self.assertEqual(Complaint.objects.count(), 0)
        self.assertContains(response, "щонайменше 10 символів")
