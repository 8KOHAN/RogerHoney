from django.conf import settings
from django.conf.urls.static import static
from django.contrib import admin
from django.http import JsonResponse
from django.urls import include, path


def api_status(request):
    return JsonResponse({"service": "ROGER HONEY API", "status": "ok"})


urlpatterns = [
    path("api/auth/", include("accounts.urls")),
    path("api/", include("api.urls")),
    path("django-admin/", admin.site.urls),
    path("health/", api_status, name="health-check"),
]

if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
