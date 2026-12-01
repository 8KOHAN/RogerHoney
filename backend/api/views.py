from django.db.models.deletion import ProtectedError
from rest_framework import mixins, status, viewsets
from rest_framework.decorators import action
from rest_framework.exceptions import ValidationError
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework.viewsets import GenericViewSet

from apiaries.models import Apiary
from catalog.models import CatalogSettings, Category, Product, ProductComment
from complaints.models import Complaint
from journal.models import Article
from accounts.models import User

from .permissions import IsAdminRole, IsCommentAuthorOrAdmin
from .serializers import (
    ApiarySerializer,
    ArticleSerializer,
    CategorySerializer,
    CatalogSettingsSerializer,
    ComplaintSerializer,
    CommentPermissionUserSerializer,
    ProductCommentSerializer,
    ProductSerializer,
)


class ProductViewSet(viewsets.ModelViewSet):
    queryset = Product.objects.prefetch_related("categories", "variants", "gallery_images").all()
    serializer_class = ProductSerializer

    def get_permissions(self):
        if self.action in ("list", "retrieve"):
            return [AllowAny()]
        if self.action == "comments":
            return [IsAuthenticated()]
        return [IsAdminRole()]

    @action(detail=True, methods=("get", "post"), url_path="comments")
    def comments(self, request, pk=None):
        product = self.get_object()
        if request.method == "GET":
            comments = product.comments.select_related("author", "product").all()
            serializer = ProductCommentSerializer(comments, many=True, context={"request": request})
            return Response(serializer.data)

        if not getattr(request.user, "can_comment", True):
            return Response(
                {"detail": "Для вашого облікового запису тимчасово вимкнено можливість залишати коментарі."},
                status=status.HTTP_403_FORBIDDEN,
            )
        serializer = ProductCommentSerializer(data=request.data, context={"request": request})
        serializer.is_valid(raise_exception=True)
        serializer.save(product=product, author=request.user)
        return Response(serializer.data, status=status.HTTP_201_CREATED)


class ProductCommentViewSet(
    mixins.ListModelMixin,
    mixins.UpdateModelMixin,
    mixins.DestroyModelMixin,
    viewsets.GenericViewSet,
):
    queryset = ProductComment.objects.select_related("product", "author").all()
    serializer_class = ProductCommentSerializer

    def get_permissions(self):
        if self.action == "list":
            return [IsAdminRole()]
        if self.action in ("update", "partial_update", "destroy"):
            return [IsCommentAuthorOrAdmin()]
        return [IsAdminRole()]

    def get_queryset(self):
        queryset = super().get_queryset()
        category_param = self.request.query_params.get("category")
        if not category_param:
            return queryset

        try:
            category_id = int(category_param)
        except (TypeError, ValueError):
            raise ValidationError({"category": "Вкажіть коректний ID категорії."})

        # A parent category includes comments for products in its subcategories too.
        category_parents = dict(Category.objects.values_list("id", "parent_id"))
        if category_id not in category_parents:
            raise ValidationError({"category": "Такої категорії не існує."})

        category_ids = {category_id}
        pending_ids = [category_id]
        while pending_ids:
            parent_id = pending_ids.pop()
            child_ids = [
                child_id
                for child_id, parent in category_parents.items()
                if parent == parent_id and child_id not in category_ids
            ]
            category_ids.update(child_ids)
            pending_ids.extend(child_ids)

        return queryset.filter(product__categories__id__in=category_ids).distinct()


class CommentPermissionUserViewSet(mixins.ListModelMixin, viewsets.GenericViewSet):
    queryset = User.objects.filter(role=User.Role.USER).order_by("username")
    serializer_class = CommentPermissionUserSerializer
    permission_classes = (IsAdminRole,)

    @action(detail=True, methods=("patch",), url_path="comment-permission")
    def comment_permission(self, request, pk=None):
        user = self.get_object()
        value = request.data.get("can_comment")
        if not isinstance(value, bool):
            return Response({"detail": "Передайте логічне значення can_comment."}, status=status.HTTP_400_BAD_REQUEST)
        user.can_comment = value
        user.save(update_fields=("can_comment",))
        return Response(self.get_serializer(user).data)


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


class CatalogSettingsView(APIView):
    """Public read access; only administrators can change catalog pagination."""

    def get_permissions(self):
        if self.request.method == "GET":
            return [AllowAny()]
        return [IsAdminRole()]

    def get(self, request):
        settings = CatalogSettings.get_solo()
        return Response(CatalogSettingsSerializer(settings).data)

    def patch(self, request):
        settings = CatalogSettings.get_solo()
        serializer = CatalogSettingsSerializer(settings, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(serializer.data)
