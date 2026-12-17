from datetime import timedelta

from django.db import transaction
from django.db.models import Q
from django.db.models.deletion import ProtectedError
from django.utils import timezone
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
from localization import translate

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
                {"detail": translate("comments.disabled")},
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
            raise ValidationError({"category": translate("catalog.category_id_invalid")})

        # A parent category includes comments for products in its subcategories too.
        category_parents = dict(Category.objects.values_list("id", "parent_id"))
        if category_id not in category_parents:
            raise ValidationError({"category": translate("catalog.category_not_found")})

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
            return Response({"detail": translate("comments.invalid_can_comment")}, status=status.HTTP_400_BAD_REQUEST)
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
                {"detail": translate("catalog.move_products_before_delete")},
                status=status.HTTP_409_CONFLICT,
            )
        try:
            return super().destroy(request, *args, **kwargs)
        except ProtectedError:
            return Response(
                {"detail": translate("catalog.category_in_use")},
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


class ComplaintViewSet(
    mixins.CreateModelMixin,
    mixins.ListModelMixin,
    mixins.RetrieveModelMixin,
    mixins.DestroyModelMixin,
    GenericViewSet,
):
    queryset = Complaint.objects.all()
    serializer_class = ComplaintSerializer

    def get_permissions(self):
        if self.action == "create":
            return [IsAuthenticated()]
        return [IsAdminRole()]

    def create(self, request, *args, **kwargs):
        """Create a complaint only if this account has not submitted one in the last minute.

        The conditional UPDATE is enforced by the database, so it works across backend
        processes and does not depend on a per-process in-memory cache.
        """
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        now = timezone.now()
        cutoff = now - timedelta(seconds=60)

        with transaction.atomic():
            updated_users = User.objects.filter(pk=request.user.pk).filter(
                Q(last_complaint_submitted_at__isnull=True)
                | Q(last_complaint_submitted_at__lte=cutoff)
            ).update(last_complaint_submitted_at=now)

            if not updated_users:
                last_submitted_at = User.objects.values_list(
                    "last_complaint_submitted_at", flat=True
                ).get(pk=request.user.pk)
                retry_after = 60
                if last_submitted_at is not None:
                    retry_after = max(
                        1,
                        int((last_submitted_at + timedelta(seconds=60) - now).total_seconds()),
                    )
                return Response(
                    {"detail": translate("complaints.rate_limit")},
                    status=status.HTTP_429_TOO_MANY_REQUESTS,
                    headers={"Retry-After": str(retry_after)},
                )

            self.perform_create(serializer)

        headers = self.get_success_headers(serializer.data)
        return Response(serializer.data, status=status.HTTP_201_CREATED, headers=headers)

    def perform_create(self, serializer):
        serializer.save()

    @action(detail=True, methods=("post",), url_path="delete")
    def delete_complaint(self, request, pk=None):
        """Provide a POST-based delete route for hosting setups that restrict DELETE."""
        complaint = self.get_object()
        complaint.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)

    def destroy(self, request, *args, **kwargs):
        """Explicitly delete the selected complaint for administrator requests."""
        complaint = self.get_object()
        complaint.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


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
