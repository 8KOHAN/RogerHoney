"""Register API routes while keeping resource implementations in their apps."""

from django.urls import path
from rest_framework.routers import DefaultRouter

from .views import (
    ApiaryViewSet,
    ArticleViewSet,
    CommentPermissionUserViewSet,
)
from catalog.translation_audit import CatalogTranslationAuditView
from complaints.views import ComplaintViewSet
from catalog.views import (
    CatalogLanguageViewSet,
    CatalogSettingsView,
    CategoryViewSet,
    ProductCommentViewSet,
    ProductViewSet,
)

router = DefaultRouter()
router.register("products", ProductViewSet, basename="product")
router.register("comments", ProductCommentViewSet, basename="comment")
router.register("comment-users", CommentPermissionUserViewSet, basename="comment-user")
router.register("categories", CategoryViewSet, basename="category")
router.register("catalog-languages", CatalogLanguageViewSet, basename="catalog-language")
router.register("apiaries", ApiaryViewSet, basename="apiary")
router.register("news", ArticleViewSet, basename="article")
router.register("complaints", ComplaintViewSet, basename="complaint")

urlpatterns = [
    path("catalog-settings/", CatalogSettingsView.as_view(), name="catalog-settings"),
    path(
        "catalog-translation-audit/",
        CatalogTranslationAuditView.as_view(),
        name="catalog-translation-audit",
    ),
] + router.urls
