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


class IsCommentAuthorOrAdmin(BasePermission):
    """Allow an active comment author or an administrator to edit/delete a comment."""

    message = "Ви можете змінювати лише власні коментарі."

    def has_permission(self, request, view):
        user = request.user
        return bool(user and user.is_authenticated and user.is_active)

    def has_object_permission(self, request, view, obj):
        user = request.user
        return bool(
            user
            and user.is_authenticated
            and user.is_active
            and (getattr(user, "role", None) == "admin" or obj.author_id == user.pk)
        )
