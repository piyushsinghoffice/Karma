from __future__ import annotations

import os

from django.db import connection
from django.http import HttpResponseRedirect
from redis import Redis
from rest_framework import status
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView


def check_database() -> bool:
    with connection.cursor() as cursor:
        cursor.execute("SELECT 1")
        row = cursor.fetchone()
    return bool(row and row[0] == 1)


def check_redis() -> bool:
    redis_url = os.getenv("REDIS_URL", "")
    if not redis_url:
      return True
    client = Redis.from_url(redis_url)
    return bool(client.ping())


class HealthCheckView(APIView):
    permission_classes = [AllowAny]
    authentication_classes: list = []

    def get(self, request):
        checks = {
            "database": _safe_check(check_database),
            "redis": _safe_check(check_redis),
        }
        overall_ok = all(checks.values())
        return Response(
            {
                "status": "ok" if overall_ok else "degraded",
                "checks": checks,
            },
            status=status.HTTP_200_OK if overall_ok else status.HTTP_503_SERVICE_UNAVAILABLE,
        )


class PasswordResetRedirectView(APIView):
    permission_classes = [AllowAny]
    authentication_classes: list = []

    def get(self, request, uidb64: str, token: str):
        redirect_base = os.getenv("PASSWORD_RESET_REDIRECT_BASE_URL", "karma://reset-password")
        separator = "&" if "?" in redirect_base else "?"

        if redirect_base.startswith("karma://"):
            return HttpResponseRedirect(f"{redirect_base.rstrip('/')}/{uidb64}/{token}")

        return HttpResponseRedirect(
            f"{redirect_base}{separator}uid={uidb64}&token={token}"
        )


def _safe_check(fn) -> bool:
    try:
        return fn()
    except Exception:
        return False
