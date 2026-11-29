from django.urls import path

from .views import ApiaryListView

urlpatterns = [
    path("apiaries/", ApiaryListView.as_view(), name="apiary-list"),
]
