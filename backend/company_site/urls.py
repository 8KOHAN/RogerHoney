from pathlib import Path

from django.conf import settings
from django.conf.urls.static import static
from django.urls import include, path, re_path
from django.views.static import serve as media_serve
from drf_spectacular.views import (
    SpectacularAPIView,
    SpectacularRedocView,
    SpectacularSwaggerView,
)

from .views import HealthCheckView, frontend_app

urlpatterns = [
    path("api/schema/", SpectacularAPIView.as_view(), name="schema"),
    path("api/docs/", SpectacularSwaggerView.as_view(url_name="schema"), name="swagger-ui"),
    path("api/redoc/", SpectacularRedocView.as_view(url_name="schema"), name="redoc"),
    path("api/auth/", include("accounts.urls")),
    path("api/", include("api.urls")),
    path("health/", HealthCheckView.as_view(), name="health-check"),
]

if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
else:
    # This keeps demo uploads visible on a single-instance hobby deployment.
    # Use durable object storage for production media files.
    urlpatterns += [
        re_path(
            r"^media/(?P<path>.*)$",
            media_serve,
            {"document_root": settings.MEDIA_ROOT},
            name="media",
        )
    ]

_frontend_index = Path(settings.BASE_DIR).parent / "frontend" / "dist" / "index.html"
if _frontend_index.is_file():
    urlpatterns += [
        re_path(r"^(?!api(?:/|$)|health(?:/|$)|static/|media/).*$", frontend_app, name="frontend-app")
    ]
