from django.test import TestCase
from rest_framework.test import APIClient

from accounts.models import User
from complaints.models import Complaint


class ComplaintApiTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.user = User.objects.create_user(
            username="complaint-user",
            email="complaint@example.com",
            password="SafePassword!903",
            loves_bees=True,
        )
        self.admin = User.objects.create_user(
            username="complaint-admin",
            email="complaint-admin@example.com",
            password="SafePassword!903",
            role=User.Role.ADMIN,
            loves_bees=True,
        )

    def complaint_payload(self):
        return {
            "full_name": "Олена Коваленко",
            "email": "olena@example.com",
            "phone": "+380501234567",
            "topic": Complaint.Topic.PRODUCT_QUALITY,
            "order_number": "RH-1024",
            "message": "Отриманий продукт пошкоджено під час доставки.",
        }

    def test_anonymous_users_cannot_create_complaints(self):
        response = self.client.post("/api/complaints/", self.complaint_payload(), format="json")
        self.assertIn(response.status_code, (401, 403))
        self.assertEqual(Complaint.objects.count(), 0)

    def test_authenticated_user_can_submit_valid_complaint(self):
        self.client.force_authenticate(user=self.user)
        response = self.client.post("/api/complaints/", self.complaint_payload(), format="json")
        self.assertEqual(response.status_code, 201)
        complaint = Complaint.objects.get(email="olena@example.com")
        self.assertEqual(complaint.status, Complaint.Status.NEW)
        self.assertEqual(complaint.topic, Complaint.Topic.PRODUCT_QUALITY)
        self.assertNotIn("status", response.data)

    def test_user_can_submit_only_one_complaint_per_minute(self):
        self.client.force_authenticate(user=self.user)

        first_response = self.client.post("/api/complaints/", self.complaint_payload(), format="json")
        second_response = self.client.post("/api/complaints/", self.complaint_payload(), format="json")

        self.assertEqual(first_response.status_code, 201)
        self.assertEqual(second_response.status_code, 429)
        self.assertEqual(Complaint.objects.count(), 1)

    def test_invalid_complaint_does_not_consume_rate_limit(self):
        self.client.force_authenticate(user=self.user)
        invalid_payload = self.complaint_payload()
        invalid_payload["message"] = "Short"

        invalid_response = self.client.post("/api/complaints/", invalid_payload, format="json")
        valid_response = self.client.post("/api/complaints/", self.complaint_payload(), format="json")

        self.assertEqual(invalid_response.status_code, 400)
        self.assertEqual(valid_response.status_code, 201)
        self.assertEqual(Complaint.objects.count(), 1)

    def test_phone_number_is_optional(self):
        self.client.force_authenticate(user=self.user)
        payload = self.complaint_payload()
        payload["phone"] = ""

        response = self.client.post("/api/complaints/", payload, format="json")

        self.assertEqual(response.status_code, 201)
        self.assertEqual(Complaint.objects.get().phone, "")

    def test_short_complaint_message_is_rejected(self):
        self.client.force_authenticate(user=self.user)
        payload = self.complaint_payload()
        payload["message"] = "Погано"
        response = self.client.post("/api/complaints/", payload, format="json")
        self.assertEqual(response.status_code, 400)
        self.assertEqual(Complaint.objects.count(), 0)

    def test_regular_users_cannot_list_or_retrieve_complaints(self):
        complaint = Complaint.objects.create(**self.complaint_payload())
        self.client.force_authenticate(user=self.user)

        list_response = self.client.get("/api/complaints/")
        detail_response = self.client.get(f"/api/complaints/{complaint.pk}/")

        delete_response = self.client.delete(f"/api/complaints/{complaint.pk}/")

        self.assertEqual(list_response.status_code, 403)
        self.assertEqual(detail_response.status_code, 403)
        self.assertEqual(delete_response.status_code, 403)
        self.assertTrue(Complaint.objects.filter(pk=complaint.pk).exists())

    def test_admin_can_list_and_retrieve_complaints(self):
        complaint = Complaint.objects.create(**self.complaint_payload())
        self.client.force_authenticate(user=self.admin)

        list_response = self.client.get("/api/complaints/")
        detail_response = self.client.get(f"/api/complaints/{complaint.pk}/")

        self.assertEqual(list_response.status_code, 200)
        self.assertEqual(len(list_response.data), 1)
        self.assertEqual(detail_response.status_code, 200)
        self.assertEqual(detail_response.data["email"], "olena@example.com")
        self.assertEqual(detail_response.data["phone"], "+380501234567")
        self.assertNotIn("status", detail_response.data)

    def test_regular_users_cannot_delete_complaints_using_post_action(self):
        complaint = Complaint.objects.create(**self.complaint_payload())
        self.client.force_authenticate(user=self.user)

        response = self.client.post(f"/api/complaints/{complaint.pk}/delete/")

        self.assertEqual(response.status_code, 403)
        self.assertTrue(Complaint.objects.filter(pk=complaint.pk).exists())

    def test_admin_can_delete_complaint_using_post_action(self):
        complaint = Complaint.objects.create(**self.complaint_payload())
        self.client.force_authenticate(user=self.admin)

        response = self.client.post(f"/api/complaints/{complaint.pk}/delete/")

        self.assertEqual(response.status_code, 204)
        self.assertFalse(Complaint.objects.filter(pk=complaint.pk).exists())

    def test_admin_can_delete_complaints_but_cannot_edit_them(self):
        complaint = Complaint.objects.create(**self.complaint_payload())
        self.client.force_authenticate(user=self.admin)

        update_response = self.client.patch(
            f"/api/complaints/{complaint.pk}/",
            {"message": "Змінений текст звернення"},
            format="json",
        )
        self.assertEqual(update_response.status_code, 405)
        complaint.refresh_from_db()
        self.assertEqual(complaint.message, self.complaint_payload()["message"])

        delete_response = self.client.delete(f"/api/complaints/{complaint.pk}/")
        self.assertEqual(delete_response.status_code, 204)
        self.assertFalse(Complaint.objects.filter(pk=complaint.pk).exists())
