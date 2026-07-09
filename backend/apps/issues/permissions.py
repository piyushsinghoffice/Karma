from rest_framework.permissions import SAFE_METHODS, BasePermission


class IsAuthenticatedForWrite(BasePermission):
    message = "Suspended users cannot perform write actions."

    def has_permission(self, request, view):
        if request.method in SAFE_METHODS:
            return True
        return bool(request.user and request.user.is_authenticated and not request.user.is_suspended)


class IsActiveAuthenticated(BasePermission):
    message = "Suspended users cannot perform this action."

    def has_permission(self, request, view):
        return bool(request.user and request.user.is_authenticated and not request.user.is_suspended)
