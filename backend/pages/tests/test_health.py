from pathlib import Path

from django.conf import settings
from django.test import TestCase
from django.urls import reverse


class ApiOnlyProjectTests(TestCase):
    def test_health_endpoint_returns_service_status(self):
        response = self.client.get(reverse("health-check"))
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()["service"], "ROGER HONEY API")
        self.assertEqual(response.json()["status"], "ok")

    def test_frontend_routes_use_the_react_shell_when_built(self):
        frontend_index = Path(settings.BASE_DIR).parent / "frontend" / "dist" / "index.html"
        response = self.client.get("/about/")

        if frontend_index.is_file():
            self.assertEqual(response.status_code, 200)
            self.assertIn("text/html", response["Content-Type"])
            content = b"".join(response.streaming_content).decode("utf-8")
            self.assertIn('id="root"', content)
        else:
            self.assertEqual(response.status_code, 404)
