from django.test import TestCase
from django.urls import reverse


class ApiOnlyProjectTests(TestCase):
    def test_health_endpoint_returns_service_status(self):
        response = self.client.get(reverse("health-check"))
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()["service"], "ROGER HONEY API")
        self.assertEqual(response.json()["status"], "ok")

    def test_legacy_frontend_routes_are_not_rendered_by_django(self):
        response = self.client.get("/about/")
        self.assertEqual(response.status_code, 404)
