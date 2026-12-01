from django.urls import path
from rest_framework.routers import DefaultRouter

from .views import (
    ApiaryViewSet, ArticleViewSet, CategoryViewSet, CommentPermissionUserViewSet,
    ComplaintViewSet, ProductCommentViewSet, ProductViewSet, CatalogSettingsView,
)

router = DefaultRouter()
router.register("products", ProductViewSet, basename="product")
router.register("comments", ProductCommentViewSet, basename="comment")
router.register("comment-users", CommentPermissionUserViewSet, basename="comment-user")
router.register("categories", CategoryViewSet, basename="category")
router.register("apiaries", ApiaryViewSet, basename="apiary")
router.register("news", ArticleViewSet, basename="article")
router.register("complaints", ComplaintViewSet, basename="complaint")

urlpatterns = [path("catalog-settings/", CatalogSettingsView.as_view(), name="catalog-settings")] + router.urls
