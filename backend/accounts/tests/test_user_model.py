"""Unit tests for the custom user model and manager."""

import pytest

from accounts.models import User


@pytest.mark.django_db
def test_create_user_normalizes_email_and_assigns_safe_defaults():
    user = User.objects.create_user(
        username="regular-user",
        email="  REGULAR@EXAMPLE.COM ",
        password="StrongPassword!739",
    )

    assert user.email == "regular@example.com"
    assert user.role == User.Role.USER
    assert user.loves_bees is False
    assert user.is_staff is False
    assert user.check_password("StrongPassword!739")


@pytest.mark.django_db
def test_create_superuser_assigns_admin_role_and_staff_flags():
    user = User.objects.create_superuser(
        username="site-admin",
        email="ADMIN@EXAMPLE.COM",
        password="StrongPassword!739",
    )

    assert user.email == "admin@example.com"
    assert user.role == User.Role.ADMIN
    assert user.is_staff is True
    assert user.is_superuser is True
    assert user.loves_bees is True


@pytest.mark.django_db
def test_create_superuser_rejects_inconsistent_staff_flag():
    with pytest.raises(ValueError, match="is_staff=True"):
        User.objects.create_superuser(
            username="invalid-admin",
            email="invalid-admin@example.com",
            password="StrongPassword!739",
            is_staff=False,
        )
