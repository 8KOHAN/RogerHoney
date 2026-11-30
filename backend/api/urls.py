from rest_framework.routers import DefaultRouter

from .views import ApiaryViewSet, ArticleViewSet, CategoryViewSet, ComplaintViewSet, ProductViewSet

router = DefaultRouter()
router.register("products", ProductViewSet, basename="product")
router.register("categories", CategoryViewSet, basename="category")
router.register("apiaries", ApiaryViewSet, basename="apiary")
router.register("news", ArticleViewSet, basename="article")
router.register("complaints", ComplaintViewSet, basename="complaint")

urlpatterns = router.urls
