"""Permission classes tied to account roles."""

from localization.catalog import lazy_translate
from rest_framework.permissions import BasePermission


class IsAdminRole(BasePermission):
    """Grant access only to active users with the explicit administrator role."""

    message = lazy_translate("api.admin_only")

    def has_permission(self, request, view):
        user = request.user
        return bool(
            user
            and user.is_authenticated
            and user.is_active
            and getattr(user, "role", None) == "admin"
        )
