from django.contrib import admin
from django.urls import include, path

from pages.views import page_not_found

handler404 = "pages.views.custom_404"

urlpatterns = [
    path("admin/", admin.site.urls),
    path("", include("pages.urls")),
    path("", include("catalog.urls")),
    path("", include("journal.urls")),
    path("", include("apiaries.urls")),
    path("", include("complaints.urls")),
    path("<path:unknown_path>", page_not_found, name="page-not-found"),
]
