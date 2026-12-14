"""Nested serializers for category and product translations."""

from django.utils.translation import gettext_lazy as _
from rest_framework import serializers

from catalog.models import CatalogLanguage, CategoryTranslation, ProductTranslation
from .languages import CatalogLanguageCodeField


class BaseCatalogTranslationSerializer(serializers.ModelSerializer):
    language = CatalogLanguageCodeField(
        slug_field="code",
        queryset=CatalogLanguage.objects.all(),
    )

    def validate_language(self, language):
        if not language.is_active:
            raise serializers.ValidationError(_("Спочатку активуйте цю мову."))
        return language

    def validate_name(self, value):
        value = value.strip()
        if not value:
            raise serializers.ValidationError(_("Назва не може бути порожньою."))
        return value


class CategoryTranslationSerializer(BaseCatalogTranslationSerializer):
    name = serializers.CharField(max_length=100, required=False, allow_blank=False)
    delete = serializers.BooleanField(required=False, write_only=True)

    class Meta:
        model = CategoryTranslation
        fields = ("language", "name", "delete", "updated_at")
        read_only_fields = ("updated_at",)


class ProductTranslationSerializer(BaseCatalogTranslationSerializer):
    name = serializers.CharField(max_length=150, required=False, allow_blank=False)
    description = serializers.CharField(required=False, allow_blank=True, trim_whitespace=True)
    delete = serializers.BooleanField(required=False, write_only=True)

    class Meta:
        model = ProductTranslation
        fields = ("language", "name", "description", "delete", "updated_at")
        read_only_fields = ("updated_at",)
