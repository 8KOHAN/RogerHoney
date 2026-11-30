from django.db.models.deletion import ProtectedError
from rest_framework import mixins, status, viewsets
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.viewsets import GenericViewSet

from apiaries.models import Apiary
from catalog.models import Category, Product
from complaints.models import Complaint
from journal.models import Article

from .permissions import IsAdminRole
from .serializers import (
    ApiarySerializer,
    ArticleSerializer,
    CategorySerializer,
    ComplaintSerializer,
    ProductSerializer,
)


class ProductViewSet(viewsets.ModelViewSet):
    queryset = Product.objects.select_related("category").prefetch_related("variants", "gallery_images").all()
    serializer_class = ProductSerializer

    def get_permissions(self):
        if self.action in ("list", "retrieve"):
            return [AllowAny()]
        return [IsAdminRole()]


class CategoryViewSet(viewsets.ModelViewSet):
    queryset = Category.objects.select_related("parent").all()
    serializer_class = CategorySerializer

    def get_permissions(self):
        if self.action in ("list", "retrieve"):
            return [AllowAny()]
        return [IsAdminRole()]

    def destroy(self, request, *args, **kwargs):
        category = self.get_object()
        if category.products.exists():
            return Response(
                {"detail": "Спочатку перемістіть або видаліть товари цієї категорії."},
                status=status.HTTP_409_CONFLICT,
            )
        try:
            return super().destroy(request, *args, **kwargs)
        except ProtectedError:
            return Response(
                {"detail": "Категорію не можна видалити, поки на неї посилаються інші записи."},
                status=status.HTTP_409_CONFLICT,
            )


class ApiaryViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = Apiary.objects.all()
    serializer_class = ApiarySerializer
    permission_classes = (IsAuthenticated,)


class ArticleViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = Article.objects.filter(is_published=True)
    serializer_class = ArticleSerializer
    permission_classes = (IsAuthenticated,)
    lookup_field = "slug"


class ComplaintViewSet(mixins.CreateModelMixin, GenericViewSet):
    queryset = Complaint.objects.none()
    serializer_class = ComplaintSerializer
    permission_classes = (IsAuthenticated,)

    def perform_create(self, serializer):
        serializer.save()
