"""Unit tests for the administrator role permission."""

from types import SimpleNamespace

import pytest

from accounts.permissions import IsAdminRole


@pytest.mark.parametrize(
    ("user", "expected"),
    [
        (SimpleNamespace(is_authenticated=False, is_active=True, role="admin"), False),
        (SimpleNamespace(is_authenticated=True, is_active=True, role="user"), False),
        (SimpleNamespace(is_authenticated=True, is_active=False, role="admin"), False),
        (SimpleNamespace(is_authenticated=True, is_active=True, role="admin"), True),
    ],
    ids=["anonymous", "regular-user", "inactive-admin", "active-admin"],
)
def test_admin_permission_checks_authentication_activity_and_role(user, expected):
    request = SimpleNamespace(user=user)

    assert IsAdminRole().has_permission(request, view=object()) is expected


def test_admin_permission_denies_missing_user():
    request = SimpleNamespace(user=None)

    assert IsAdminRole().has_permission(request, view=object()) is False
