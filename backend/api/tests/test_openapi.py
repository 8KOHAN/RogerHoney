"""Tests for the public OpenAPI schema and interactive documentation."""

import json

from django.test import TestCase
from django.urls import reverse


class OpenApiDocumentationTests(TestCase):
    def test_swagger_ui_is_available_without_authentication(self):
        response = self.client.get(reverse("swagger-ui"))

        self.assertEqual(response.status_code, 200)
        self.assertContains(response, "swagger-ui")

    def test_openapi_schema_documents_core_api_routes(self):
        response = self.client.get(reverse("schema"), {"format": "json"})

        self.assertEqual(response.status_code, 200)
        schema = json.loads(response.content)

        self.assertEqual(schema["info"]["title"], "ROGER HONEY API")
        self.assertIn("/api/auth/login/", schema["paths"])
        self.assertIn("/api/products/", schema["paths"])
        self.assertIn("/api/complaints/", schema["paths"])
        self.assertIn("/health/", schema["paths"])

        product_parameters = schema["paths"]["/api/products/"]["get"]["parameters"]
        language_parameter = next(
            parameter for parameter in product_parameters
            if parameter["name"] == "X-Language"
        )
        self.assertEqual(language_parameter["schema"]["enum"], ["en", "uk"])
