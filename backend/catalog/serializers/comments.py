"""Serializers for catalog comments and localized product references."""

from django.utils.translation import gettext_lazy as _
from rest_framework import serializers

from catalog.localization import get_requested_catalog_language_code
from catalog.models import ProductComment


class ProductCommentSerializer(serializers.ModelSerializer):
    product_id = serializers.IntegerField(source="product.id", read_only=True)
    product_name = serializers.SerializerMethodField()
    author_id = serializers.IntegerField(source="author.id", read_only=True)
    author_name = serializers.SerializerMethodField()
    author_avatar_background = serializers.CharField(source="author.avatar_background", read_only=True)
    author_avatar_letter = serializers.CharField(source="author.avatar_letter", read_only=True)
    text = serializers.CharField(max_length=2000, trim_whitespace=True)

    class Meta:
        model = ProductComment
        fields = (
            "id", "product_id", "product_name", "author_id", "author_name",
            "author_avatar_background", "author_avatar_letter", "text", "created_at",
        )
        read_only_fields = (
            "id", "product_id", "product_name", "author_id", "author_name",
            "author_avatar_background", "author_avatar_letter", "created_at",
        )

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
