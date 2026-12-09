from django.conf import settings
from django.conf.urls.static import static
from django.urls import include, path

from .views import HealthCheckView

urlpatterns = [
    path("api/auth/", include("accounts.urls")),
    path("api/", include("api.urls")),
    path("health/", HealthCheckView.as_view(), name="health-check"),
]

if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
