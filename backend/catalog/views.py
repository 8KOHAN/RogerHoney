"""Viewsets for localized catalog resources."""

from django.conf import settings
from django.db import connection
from django.db.models import Count
from django.db.models.deletion import ProtectedError
from django.utils.translation import gettext as _
from drf_spectacular.utils import extend_schema, inline_serializer
from rest_framework import mixins, serializers, status, viewsets
from rest_framework.pagination import PageNumberPagination
from rest_framework.decorators import action
from rest_framework.exceptions import ValidationError
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from accounts.models import User
from accounts.permissions import IsAdminRole
from catalog.localization import get_requested_catalog_language_code, order_by_localized_name
from catalog.models import (
    CatalogLanguage,
    CatalogSettings,
    Category,
    CategoryTranslation,
    Product,
    ProductComment,
    ProductTranslation,
    normalize_language_code,
)
from catalog.permissions import IsCommentAuthorOrAdmin
from catalog.serializers import (
    CatalogLanguageSerializer,
    CatalogSettingsSerializer,
    CategoryManagementSerializer,
    CategorySerializer,
    ProductCommentSerializer,
    ProductManagementSerializer,
    ProductSerializer,
)


class ProductCommentPagination(PageNumberPagination):
    """Bound comment payloads so large discussions are loaded incrementally."""

    page_size = 20
    page_size_query_param = "page_size"
    max_page_size = 50


def get_comment_descendant_counts(product_id, comment_ids):
    """Count all descendants for a page of comments without loading comment text."""
    if not comment_ids:
        return {}

    table = connection.ops.quote_name(ProductComment._meta.db_table)
    placeholders = ", ".join(["%s"] * len(comment_ids))
    sql = f"""
        WITH RECURSIVE comment_descendants(root_id, descendant_id) AS (
            SELECT id, id
            FROM {table}
            WHERE id IN ({placeholders}) AND product_id = %s

            UNION ALL

            SELECT tree.root_id, child.id
            FROM comment_descendants AS tree
            INNER JOIN {table} AS child ON child.parent_id = tree.descendant_id
            WHERE child.product_id = %s
        )
        SELECT root_id, COUNT(*) - 1 AS descendant_count
        FROM comment_descendants
        GROUP BY root_id
    """
    with connection.cursor() as cursor:
        cursor.execute(sql, [*comment_ids, product_id, product_id])
        return {comment_id: count for comment_id, count in cursor.fetchall()}


class CatalogLanguageViewSet(viewsets.ModelViewSet):
    """Expose supported catalog languages; only administrators may manage them."""

    queryset = CatalogLanguage.objects.all()
    serializer_class = CatalogLanguageSerializer

    def get_permissions(self):
        if self.action in ("list", "retrieve"):
            return [AllowAny()]
        return [IsAdminRole()]

    def get_queryset(self):
        queryset = super().get_queryset()
        user = self.request.user
        if user.is_authenticated and getattr(user, "role", None) == User.Role.ADMIN:
            return queryset
        return queryset.filter(is_active=True)

    def destroy(self, request, *args, **kwargs):
        language = self.get_object()
        if language.is_required:
            if language.is_default:
                message = _("Мову за замовчуванням не можна видалити.")
            else:
                message = _("Мову, налаштовану в інтерфейсі, не можна видалити.")
            return Response({"detail": message}, status=status.HTTP_409_CONFLICT)
        if language.product_translations.exists() or language.category_translations.exists():
            return Response(
                {"detail": _("Мова вже має переклади. Вимкніть її замість видалення.")},
                status=status.HTTP_409_CONFLICT,
            )
        try:
            return super().destroy(request, *args, **kwargs)
        except ProtectedError:
            return Response(
                {"detail": _("Мова вже має переклади. Вимкніть її замість видалення.")},
                status=status.HTTP_409_CONFLICT,
            )


class ProductViewSet(viewsets.ModelViewSet):
    """Public catalog reads and administrator-only catalog management."""

    serializer_class = ProductSerializer

    def get_permissions(self):
        if self.action in ("list", "retrieve"):
            return [AllowAny()]
        if self.action == "comments":
            # Product discussions are public, but only authenticated users may post.
            if self.request.method == "GET":
                return [AllowAny()]
            return [IsAuthenticated()]
        return [IsAdminRole()]

    def get_serializer_class(self):
        user = self.request.user
        is_admin = bool(user.is_authenticated and getattr(user, "role", None) == User.Role.ADMIN)
        if self.action not in ("list", "retrieve", "comments") or is_admin:
            return ProductManagementSerializer
        return ProductSerializer

    def get_queryset(self):
        queryset = Product.objects.prefetch_related(
            "categories__translations__language",
            "translations__language",
            "variants",
            "gallery_images",
        )
        return order_by_localized_name(
            queryset,
            ProductTranslation,
            "product",
            get_requested_catalog_language_code(self.request),
        )

    @action(
        detail=True,
        methods=("delete",),
        url_path=r"translations/(?P<language_code>[^/.]+)",
    )
    def delete_translation(self, request, pk=None, language_code=None):
        product = self.get_object()
        language_code = normalize_language_code(language_code)
        if language_code == normalize_language_code(
            getattr(settings, "CATALOG_DEFAULT_LANGUAGE", "uk")
        ):
            return Response(
                {"detail": _("Не можна видалити переклад мовою за замовчуванням.")},
                status=status.HTTP_409_CONFLICT,
            )
        deleted, _details = ProductTranslation.objects.filter(
            product=product,
            language__code=language_code,
        ).delete()
        if not deleted:
            return Response(
                {"detail": _("Переклад для цієї мови не знайдено.")},
                status=status.HTTP_404_NOT_FOUND,
            )
        return Response(status=status.HTTP_204_NO_CONTENT)

    @action(detail=True, methods=("get", "post"), url_path="comments")
    def comments(self, request, pk=None):
        product = self.get_object()
        if request.method == "GET":
            comments = product.comments.select_related("author", "product").prefetch_related(
                "product__translations__language"
            )
            parent_param = request.query_params.get("parent_id")
            if parent_param is None:
                comments = comments.filter(parent__isnull=True).order_by("-created_at", "-id")
            else:
                try:
                    parent_id = int(parent_param)
                except (TypeError, ValueError) as exc:
                    raise ValidationError({"parent_id": _("Вкажіть коректний ID коментаря.")}) from exc
                if not product.comments.filter(pk=parent_id).exists():
                    raise ValidationError({"parent_id": _("Коментар не належить цьому товару.")})
                comments = comments.filter(parent_id=parent_id).order_by("created_at", "id")

            paginator = ProductCommentPagination()
            page = paginator.paginate_queryset(comments, request, view=self)
            page_comment_ids = [comment.pk for comment in page] if page else []
            descendant_counts = get_comment_descendant_counts(product.pk, page_comment_ids)
            serializer = ProductCommentSerializer(
                page,
                many=True,
                context={
                    "request": request,
                    "product": product,
                    "descendant_counts": descendant_counts,
                },
            )
            response = paginator.get_paginated_response(serializer.data)
            response.data["total_count"] = product.comments.count()
            return response

        if (
            getattr(request.user, "role", None) != User.Role.ADMIN
            and not getattr(request.user, "can_comment", True)
        ):
            return Response(
                {"detail": _("Для вашого облікового запису тимчасово вимкнено можливість залишати коментарі.")},
                status=status.HTTP_403_FORBIDDEN,
            )
        serializer = ProductCommentSerializer(
            data=request.data,
            context={"request": request, "product": product},
        )
        serializer.is_valid(raise_exception=True)
        serializer.save(product=product, author=request.user)
        return Response(serializer.data, status=status.HTTP_201_CREATED)


class ProductCommentViewSet(
    mixins.ListModelMixin,
    mixins.UpdateModelMixin,
    mixins.DestroyModelMixin,
    viewsets.GenericViewSet,
):
    queryset = ProductComment.objects.select_related("product", "author").prefetch_related(
        "product__translations__language"
    ).annotate(reply_count=Count("replies", distinct=True))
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
        except (TypeError, ValueError) as exc:
            raise ValidationError({"category": _("Вкажіть коректний ID категорії.")}) from exc

        # A parent category includes comments for products in its subcategories too.
        category_parents = dict(Category.objects.values_list("id", "parent_id"))
        if category_id not in category_parents:
            raise ValidationError({"category": _("Такої категорії не існує.")})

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


class CategoryViewSet(viewsets.ModelViewSet):
    serializer_class = CategorySerializer

    def get_permissions(self):
        if self.action in ("list", "retrieve"):
            return [AllowAny()]
        return [IsAdminRole()]

    def get_serializer_class(self):
        user = self.request.user
        is_admin = bool(user.is_authenticated and getattr(user, "role", None) == User.Role.ADMIN)
        if self.action not in ("list", "retrieve") or is_admin:
            return CategoryManagementSerializer
        return CategorySerializer

    def get_queryset(self):
        queryset = Category.objects.select_related("parent").prefetch_related(
            "translations__language"
        )
        return order_by_localized_name(
            queryset,
            CategoryTranslation,
            "category",
            get_requested_catalog_language_code(self.request),
        )

    @action(
        detail=True,
        methods=("delete",),
        url_path=r"translations/(?P<language_code>[^/.]+)",
    )
    def delete_translation(self, request, pk=None, language_code=None):
        category = self.get_object()
        language_code = normalize_language_code(language_code)
        if language_code == normalize_language_code(
            getattr(settings, "CATALOG_DEFAULT_LANGUAGE", "uk")
        ):
            return Response(
                {"detail": _("Не можна видалити переклад мовою за замовчуванням.")},
                status=status.HTTP_409_CONFLICT,
            )
        deleted, _details = CategoryTranslation.objects.filter(
            category=category,
            language__code=language_code,
        ).delete()
        if not deleted:
            return Response(
                {"detail": _("Переклад для цієї мови не знайдено.")},
                status=status.HTTP_404_NOT_FOUND,
            )
        return Response(status=status.HTTP_204_NO_CONTENT)

    def destroy(self, request, *args, **kwargs):
        category = self.get_object()
        if category.products.exists():
            return Response(
                {"detail": _("Спочатку перемістіть або видаліть товари цієї категорії.")},
                status=status.HTTP_409_CONFLICT,
            )
        try:
            return super().destroy(request, *args, **kwargs)
        except ProtectedError:
            return Response(
                {"detail": _("Категорію не можна видалити, поки на неї посилаються інші записи.")},
                status=status.HTTP_409_CONFLICT,
            )


class CatalogSettingsView(APIView):
    """Public read access; only administrators can change catalog pagination."""

    def get_permissions(self):
        if self.request.method == "GET":
            return [AllowAny()]
        return [IsAdminRole()]

    @extend_schema(
        summary="Get public catalog settings",
        responses=CatalogSettingsSerializer,
    )
    def get(self, request):
        catalog_settings = CatalogSettings.get_solo()
        return Response(CatalogSettingsSerializer(catalog_settings).data)

    @extend_schema(
        summary="Update catalog settings",
        request=inline_serializer(
            name="CatalogSettingsUpdateRequest",
            fields={
                "products_per_page": serializers.IntegerField(
                    min_value=1,
                    max_value=60,
                    required=False,
                ),
            },
        ),
        responses=CatalogSettingsSerializer,
    )
    def patch(self, request):
        catalog_settings = CatalogSettings.get_solo()
        serializer = CatalogSettingsSerializer(catalog_settings, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(serializer.data)
