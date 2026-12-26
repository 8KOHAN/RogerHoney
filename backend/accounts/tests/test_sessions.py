from django.test import TestCase
from rest_framework.test import APIClient

from accounts.models import User


class AccountSessionApiTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.user = User.objects.create_user(
            username="session-user",
            email="session-user@example.com",
            password="StrongPass!749",
            first_name="Bee",
            loves_bees=True,
        )

    def get_csrf_token(self):
        response = self.client.get("/api/auth/csrf/")
        self.assertEqual(response.status_code, 200, response.data)
        return response.data["csrfToken"]

    def test_login_accepts_email_and_creates_a_session(self):
        csrf_token = self.get_csrf_token()
        response = self.client.post(
            "/api/auth/login/",
            {"identifier": "SESSION-USER@EXAMPLE.COM", "password": "StrongPass!749"},
            format="json",
            HTTP_X_CSRFTOKEN=csrf_token,
        )

        self.assertEqual(response.status_code, 200, response.data)
        self.assertEqual(response.data["user"]["id"], self.user.pk)

        profile = self.client.get("/api/auth/me/")
        self.assertEqual(profile.status_code, 200)
        self.assertEqual(profile.data["user"]["username"], self.user.username)

    def test_invalid_login_returns_401(self):
        csrf_token = self.get_csrf_token()
        response = self.client.post(
            "/api/auth/login/",
            {"identifier": self.user.username, "password": "incorrect-password"},
            format="json",
            HTTP_X_LANGUAGE="uk",
            HTTP_X_CSRFTOKEN=csrf_token,
        )

        self.assertEqual(response.status_code, 401)
        self.assertEqual(response.data["detail"], "Неправильні дані для входу.")

    def test_anonymous_user_cannot_read_or_update_profile(self):
        get_response = self.client.get("/api/auth/me/")
        csrf_token = self.get_csrf_token()
        patch_response = self.client.patch(
            "/api/auth/me/",
            {"first_name": "Updated"},
            format="json",
            HTTP_X_CSRFTOKEN=csrf_token,
        )

        self.assertEqual(get_response.status_code, 401)
        self.assertEqual(patch_response.status_code, 401)

    def test_logout_ends_the_session(self):
        self.client.force_login(self.user)
        csrf_token = self.get_csrf_token()

        logout_response = self.client.post(
            "/api/auth/logout/",
            {},
            format="json",
            HTTP_X_CSRFTOKEN=csrf_token,
        )
        profile_response = self.client.get("/api/auth/me/")

        self.assertEqual(logout_response.status_code, 200)
        self.assertEqual(profile_response.status_code, 401)

    def test_unsafe_auth_request_requires_a_csrf_token(self):
        csrf_client = APIClient(enforce_csrf_checks=True)
        registration_data = {
            "username": "csrf_user",
            "email": "csrf-user@example.com",
            "password": "StrongPass!749",
            "password_confirm": "StrongPass!749",
            "loves_bees": True,
        }

        denied = csrf_client.post("/api/auth/register/", registration_data, format="json")
        self.assertEqual(denied.status_code, 403)

        token_response = csrf_client.get("/api/auth/csrf/")
        token = token_response.data["csrfToken"]
        accepted = csrf_client.post(
            "/api/auth/register/",
            registration_data,
            format="json",
            HTTP_X_CSRFTOKEN=token,
        )

        self.assertEqual(token_response.status_code, 200)
        self.assertEqual(accepted.status_code, 201, accepted.data)
