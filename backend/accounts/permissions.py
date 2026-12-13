"""Permission classes tied to account roles."""

from django.utils.translation import gettext_lazy as _
from rest_framework.permissions import BasePermission


class IsAdminRole(BasePermission):
    """Grant access only to active users with the explicit administrator role."""

    message = _("Ця дія доступна лише адміністратору.")

    def has_permission(self, request, view):
        user = request.user
        return bool(
            user
            and user.is_authenticated
            and user.is_active
            and getattr(user, "role", None) == "admin"
        )
