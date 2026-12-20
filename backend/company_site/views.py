"""Project-level endpoints for the API and React frontend."""

from pathlib import Path

from django.conf import settings
from django.http import FileResponse, Http404
from drf_spectacular.utils import extend_schema, inline_serializer
from rest_framework import serializers
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView


class HealthCheckView(APIView):
    """Report whether the API process is responding."""

    authentication_classes = ()
    permission_classes = (AllowAny,)

    @extend_schema(
        summary="Check API health",
        responses={
            200: inline_serializer(
                name="HealthCheckResponse",
                fields={
                    "service": serializers.CharField(),
                    "status": serializers.CharField(),
                },
            ),
        },
    )
    def get(self, request):
        return Response({"service": "ROGER HONEY API", "status": "ok"})


_FRONTEND_INDEX = Path(settings.BASE_DIR).parent / "frontend" / "dist" / "index.html"


def frontend_app(request):
    """Serve the built React single-page application for browser routes."""
    if not _FRONTEND_INDEX.is_file():
        raise Http404("The frontend build was not found.")
    return FileResponse(_FRONTEND_INDEX.open("rb"), content_type="text/html; charset=utf-8")
