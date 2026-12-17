from django.test import TestCase
from rest_framework.test import APIClient

from accounts.models import User
from .models import Complaint


class ComplaintApiTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.user = User.objects.create_user(
            username="complaint-user",
            email="complaint@example.com",
            password="SafePassword!903",
            loves_bees=True,
        )

    def test_anonymous_users_cannot_create_complaints(self):
        response = self.client.post("/api/complaints/", {
            "full_name": "Олена Коваленко",
            "email": "olena@example.com",
            "topic": Complaint.Topic.OTHER,
            "message": "Детальний опис ситуації для перевірки.",
        }, format="json")
        self.assertIn(response.status_code, (401, 403))
        self.assertEqual(Complaint.objects.count(), 0)

    def test_authenticated_user_can_submit_valid_complaint(self):
        self.client.force_authenticate(user=self.user)
        response = self.client.post("/api/complaints/", {
            "full_name": "Олена Коваленко",
            "email": "olena@example.com",
            "phone": "+380501234567",
            "topic": Complaint.Topic.PRODUCT_QUALITY,
            "order_number": "RH-1024",
            "message": "Отриманий продукт пошкоджено під час доставки.",
        }, format="json")
        self.assertEqual(response.status_code, 201)
        complaint = Complaint.objects.get(email="olena@example.com")
        self.assertEqual(complaint.status, Complaint.Status.NEW)
        self.assertEqual(complaint.topic, Complaint.Topic.PRODUCT_QUALITY)

    def test_short_complaint_message_is_rejected(self):
        self.client.force_authenticate(user=self.user)
        response = self.client.post("/api/complaints/", {
            "full_name": "Олена",
            "email": "olena@example.com",
            "topic": Complaint.Topic.OTHER,
            "message": "Погано",
        }, format="json")
        self.assertEqual(response.status_code, 400)
        self.assertEqual(Complaint.objects.count(), 0)
