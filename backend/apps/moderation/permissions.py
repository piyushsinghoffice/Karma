from rest_framework.permissions import BasePermission

from apps.accounts.models import UserRole


class IsModeratorOrAdmin(BasePermission):
    def has_permission(self, request, view):
        return bool(
            request.user
            and request.user.is_authenticated
            and not request.user.is_suspended
            and request.user.role in {UserRole.MODERATOR, UserRole.ADMIN}
        )
