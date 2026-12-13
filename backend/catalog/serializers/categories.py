"""Localized category representations and administrative writes."""

from django.conf import settings
from django.db import transaction
from django.utils.translation import gettext_lazy as _
from rest_framework import serializers

from catalog.models import Category, CategoryTranslation, normalize_language_code
from .common import (
    LocalizedCatalogRepresentationMixin,
    _upsert_translations,
    category_slug_from_name,
    extract_translation_payload,
    validate_translation_input,
    _translated_text,
)
from catalog.localization import get_requested_catalog_language_code
from .translations import CategoryTranslationSerializer


class CategorySerializer(serializers.ModelSerializer):
    name = serializers.SerializerMethodField()
    description = serializers.SerializerMethodField()
    parent = serializers.PrimaryKeyRelatedField(read_only=True, allow_null=True)

    class Meta:
        model = Category
        fields = ("id", "name", "slug", "description", "parent")
        read_only_fields = fields

    def get_name(self, instance):
        return self._localized_text(instance, "name")

    def get_description(self, instance):
        return self._localized_text(instance, "description")

    def _localized_text(self, instance, field_name):
        request = self.context.get("request")
        language_code = get_requested_catalog_language_code(request)
        return _translated_text(instance, language_code, field_name)


class CategoryManagementSerializer(LocalizedCatalogRepresentationMixin, CategorySerializer):
    name = serializers.CharField(required=False, write_only=True, max_length=100, allow_blank=False)
    description = serializers.CharField(required=False, write_only=True, allow_blank=True, trim_whitespace=True)
    slug = serializers.SlugField(required=False, allow_blank=True)
    parent = serializers.PrimaryKeyRelatedField(queryset=Category.objects.all(), required=False, allow_null=True)
    translations = CategoryTranslationSerializer(many=True, required=False)

    class Meta(CategorySerializer.Meta):
        fields = CategorySerializer.Meta.fields + ("translations",)
        read_only_fields = ("id",)

    def validate_slug(self, value):
        if value:
            existing = Category.objects.filter(slug=value)
            if self.instance is not None:
                existing = existing.exclude(pk=self.instance.pk)
            if existing.exists():
                raise serializers.ValidationError(_("URL-код уже використовується."))
        return value.strip()

    def validate_parent(self, parent):
        instance = self.instance
        ancestor = parent
        while instance and ancestor is not None:
            if ancestor.pk == instance.pk:
                raise serializers.ValidationError(_("Не можна створити циклічний зв'язок між категоріями."))
            ancestor = ancestor.parent
        return parent

    def validate(self, attrs):
        validate_translation_input(
            serializer=self,
            attrs=attrs,
            description_required_for_default=False,
            entity_label=_("категорії"),
        )
        return attrs

    def _translation_payload(self, validated_data, instance=None):
        return extract_translation_payload(
            validated_data=validated_data,
            instance=instance,
            translation_model=CategoryTranslation,
            owner_field="category",
        )

    def _slug_from_translations(self, attrs, instance=None):
        supplied_slug = (attrs.get("slug") or "").strip()
        if supplied_slug:
            return supplied_slug
        if instance is not None and "slug" not in attrs:
            return instance.slug

        default_code = normalize_language_code(
            getattr(settings, "CATALOG_DEFAULT_LANGUAGE", "uk")
        )
        name = None
        for translation in attrs.get("translations", []) or []:
            if translation["language"].code == default_code and translation.get("name"):
                name = translation["name"]
                break
        if name is None and instance is not None:
            translation = instance.get_translation(default_code)
            name = translation.name if translation else None
        base_slug = category_slug_from_name(name or "category")
        candidate = base_slug
        suffix = 2
        queryset = Category.objects.all()
        if instance is not None:
            queryset = queryset.exclude(pk=instance.pk)
        while queryset.filter(slug=candidate).exists():
            candidate = f"{base_slug}-{suffix}"
            suffix += 1
        return candidate

    @transaction.atomic
    def create(self, validated_data):
        translations_data = self._translation_payload(validated_data)
        validated_data.pop("name", None)
        validated_data.pop("description", None)
        validated_data["slug"] = self._slug_from_translations({**validated_data, "translations": translations_data})
        category = Category.objects.create(**validated_data)
        _upsert_translations(category, CategoryTranslation, "category", translations_data)
        return category

    @transaction.atomic
    def update(self, instance, validated_data):
        translations_data = self._translation_payload(validated_data, instance=instance)
        validated_data.pop("name", None)
        validated_data.pop("description", None)
        validated_data["slug"] = self._slug_from_translations(validated_data, instance=instance)
        category = super().update(instance, validated_data)
        _upsert_translations(category, CategoryTranslation, "category", translations_data)
        if hasattr(category, "_prefetched_objects_cache"):
            category._prefetched_objects_cache = {}
        return category
