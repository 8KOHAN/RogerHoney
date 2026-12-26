"""Serializers for catalog comments and localized product references."""

from django.utils.translation import gettext_lazy as _
from rest_framework import serializers

from catalog.localization import get_requested_catalog_language_code
from catalog.models import ProductComment


MAX_COMMENT_NESTING_LEVEL = 4


class ProductCommentSerializer(serializers.ModelSerializer):
    product_id = serializers.IntegerField(source="product.id", read_only=True)
    product_name = serializers.SerializerMethodField()
    author_id = serializers.IntegerField(source="author.id", read_only=True)
    author_name = serializers.SerializerMethodField()
    author_avatar_background = serializers.CharField(source="author.avatar_background", read_only=True)
    author_avatar_letter = serializers.CharField(source="author.avatar_letter", read_only=True)
    author_role = serializers.CharField(source="author.role", read_only=True)
    author_can_comment = serializers.BooleanField(source="author.can_comment", read_only=True)
    parent_id = serializers.PrimaryKeyRelatedField(
        source="parent",
        queryset=ProductComment.objects.select_related("product"),
        required=False,
        allow_null=True,
    )
    reply_count = serializers.SerializerMethodField()
    text = serializers.CharField(max_length=2000, trim_whitespace=True)

    class Meta:
        model = ProductComment
        fields = (
            "id", "product_id", "product_name", "author_id", "author_name",
            "author_avatar_background", "author_avatar_letter", "author_role",
            "author_can_comment", "parent_id", "reply_count", "text", "created_at",
        )
        read_only_fields = (
            "id", "product_id", "product_name", "author_id", "author_name",
            "author_avatar_background", "author_avatar_letter", "author_role",
            "author_can_comment", "created_at",
        )

    def get_fields(self):
        fields = super().get_fields()
        # Replies are assigned on creation only; editing text must not move a comment
        # into another thread or create a cycle.
        if self.instance is not None:
            fields["parent_id"].read_only = True
        return fields

    def validate_parent_id(self, parent):
        if parent is None:
            return parent

        product = self.context.get("product")
        if product is None and self.instance is not None:
            product = self.instance.product
        if product is not None and parent.product_id != product.pk:
            raise serializers.ValidationError(_("Відповідь має стосуватися того самого товару."))

        # Count the parent itself as level 1 so the complete thread has at most
        # four levels, including the original comment.
        parent_level = 1
        ancestor = parent.parent
        visited_ids = {parent.pk}
        while ancestor is not None and ancestor.pk not in visited_ids:
            parent_level += 1
            visited_ids.add(ancestor.pk)
            ancestor = ancestor.parent

        if parent_level >= MAX_COMMENT_NESTING_LEVEL:
            raise serializers.ValidationError(
                _("Максимальна глибина вкладеності коментарів — 4 рівні.")
            )
        return parent


    def get_reply_count(self, instance):
        descendant_counts = self.context.get("descendant_counts")
        if descendant_counts is not None:
            return descendant_counts.get(instance.pk, 0)

        annotated_count = getattr(instance, "reply_count", None)
        if annotated_count is not None:
            return annotated_count
        return instance.replies.count()

    def get_product_name(self, instance):
        request = self.context.get("request")
        language_code = get_requested_catalog_language_code(request)
        translation = instance.product.get_translation(language_code)
        return translation.name if translation else ""

    def get_author_name(self, instance):
        return instance.author.first_name.strip() or instance.author.username

    def validate_text(self, value):
        value = value.strip()
        if len(value) < 2:
            raise serializers.ValidationError(_("Коментар має містити щонайменше 2 символи."))
        return value
