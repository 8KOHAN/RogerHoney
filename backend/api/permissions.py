from rest_framework.permissions import BasePermission


class IsAdminRole(BasePermission):
    """Grant write access only to active users with the explicit admin role."""

    message = "Ця дія доступна лише адміністратору."

    def has_permission(self, request, view):
        user = request.user
        return bool(
            user
            and user.is_authenticated
            and user.is_active
            and getattr(user, "role", None) == "admin"
        )
