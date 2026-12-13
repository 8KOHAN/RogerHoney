"""Permissions for catalog-owned resources."""

from django.utils.translation import gettext_lazy as _
from rest_framework.permissions import BasePermission


class IsCommentAuthorOrAdmin(BasePermission):
    """Allow an active comment author or administrator to edit/delete a comment."""

    message = _("Ви можете змінювати лише власні коментарі.")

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
