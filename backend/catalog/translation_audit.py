"""Build read-only translation completeness reports for the catalog."""

from django.conf import settings
from django.db.models import Q
from drf_spectacular.utils import OpenApiResponse, extend_schema, inline_serializer
from rest_framework import serializers
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from accounts.permissions import IsAdminRole
from catalog.models import CatalogLanguage, Category, Product, normalize_language_code


def _is_empty(value):
    return not isinstance(value, str) or not value.strip()


def _translations_by_language(entity):
    return {
        translation.language_id: translation
        for translation in entity.translations.all()
    }


def _display_name(translations_by_language, language_by_id, default_language_id, fallback):
    """Prefer the default-language name, then any available non-empty name."""
    default_translation = translations_by_language.get(default_language_id)
    if default_translation and not _is_empty(default_translation.name):
        return default_translation.name.strip()

    for language in language_by_id.values():
        translation = translations_by_language.get(language.id)
        if translation and not _is_empty(translation.name):
            return translation.name.strip()

    return fallback


class CatalogTranslationAuditView(APIView):
    """Return missing product/category content translations to administrators."""

    permission_classes = (IsAuthenticated, IsAdminRole)

    @extend_schema(
        summary="Audit catalog translation completeness",
        responses={
            200: inline_serializer(
                name="CatalogTranslationAuditResponse",
                fields={
                    "summary": inline_serializer(
                        name="CatalogTranslationAuditSummary",
                        fields={
                            "products_count": serializers.IntegerField(),
                            "categories_count": serializers.IntegerField(),
                            "languages_count": serializers.IntegerField(),
                            "checked_translations": serializers.IntegerField(),
                            "incomplete_translations": serializers.IntegerField(),
                            "required_fields": serializers.IntegerField(),
                            "missing_fields": serializers.IntegerField(),
                            "missing_product_names": serializers.IntegerField(),
                            "missing_product_descriptions": serializers.IntegerField(),
                            "missing_category_names": serializers.IntegerField(),
                            "completion_percentage": serializers.IntegerField(),
                        },
                    ),
                    "languages": inline_serializer(
                        name="CatalogTranslationLanguageSummary",
                        many=True,
                        fields={
                            "code": serializers.CharField(),
                            "name": serializers.CharField(),
                            "native_name": serializers.CharField(),
                            "is_active": serializers.BooleanField(),
                            "is_default": serializers.BooleanField(),
                            "products_count": serializers.IntegerField(),
                            "categories_count": serializers.IntegerField(),
                            "required_fields": serializers.IntegerField(),
                            "missing_fields": serializers.IntegerField(),
                            "missing_product_names": serializers.IntegerField(),
                            "missing_product_descriptions": serializers.IntegerField(),
                            "missing_category_names": serializers.IntegerField(),
                            "incomplete_translations": serializers.IntegerField(),
                            "completion_percentage": serializers.IntegerField(),
                        },
                    ),
                    "items": inline_serializer(
                        name="CatalogTranslationAuditItem",
                        many=True,
                        fields={
                            "id": serializers.CharField(),
                            "entity_type": serializers.ChoiceField(choices=("product", "category")),
                            "entity_id": serializers.IntegerField(),
                            "entity_name": serializers.CharField(),
                            "slug": serializers.CharField(allow_null=True),
                            "language_code": serializers.CharField(),
                            "language_name": serializers.CharField(),
                            "language_native_name": serializers.CharField(),
                            "translation_exists": serializers.BooleanField(),
                            "missing_fields": serializers.ListField(child=serializers.CharField()),
                        },
                    ),
                },
            ),
            401: OpenApiResponse(description="Authentication is required."),
            403: OpenApiResponse(description="Administrator access is required."),
        },
    )
    def get(self, request):
        default_language_code = normalize_language_code(
            getattr(settings, "CATALOG_DEFAULT_LANGUAGE", "uk")
        )

        # Enabled languages are required for public catalog content. Always
        # include the configured default language because it is the fallback.
        languages = list(
            CatalogLanguage.objects.filter(
                Q(is_active=True) | Q(code=default_language_code)
            ).order_by("sort_order", "code")
        )
        language_by_id = {language.id: language for language in languages}
        default_language = next(
            (language for language in languages if language.code == default_language_code),
            None,
        )
        default_language_id = default_language.id if default_language else None

        products = list(
            Product.objects.prefetch_related("translations__language").order_by("id")
        )
        categories = list(
            Category.objects.prefetch_related("translations__language").order_by("id")
        )
        product_translation_maps = {
            product.pk: _translations_by_language(product) for product in products
        }
        category_translation_maps = {
            category.pk: _translations_by_language(category) for category in categories
        }
        product_names = {
            product.pk: _display_name(
                product_translation_maps[product.pk],
                language_by_id,
                default_language_id,
                f"Product #{product.pk}",
            )
            for product in products
        }
        category_names = {
            category.pk: _display_name(
                category_translation_maps[category.pk],
                language_by_id,
                default_language_id,
                f"Category #{category.pk}",
            )
            for category in categories
        }

        language_summaries = []
        incomplete_items = []
        missing_product_names = 0
        missing_product_descriptions = 0
        missing_category_names = 0

        for language in languages:
            language_missing_product_names = 0
            language_missing_product_descriptions = 0
            language_missing_category_names = 0
            language_incomplete_translations = 0

            for product in products:
                translation = product_translation_maps[product.pk].get(language.id)
                missing_fields = []

                if translation is None or _is_empty(translation.name):
                    missing_fields.append("name")
                    language_missing_product_names += 1
                    missing_product_names += 1

                if translation is None or _is_empty(translation.description):
                    missing_fields.append("description")
                    language_missing_product_descriptions += 1
                    missing_product_descriptions += 1

                if missing_fields:
                    language_incomplete_translations += 1
                    incomplete_items.append({
                        "id": f"product:{product.pk}:{language.code}",
                        "entity_type": "product",
                        "entity_id": product.pk,
                        "entity_name": product_names[product.pk],
                        "slug": None,
                        "language_code": language.code,
                        "language_name": language.name,
                        "language_native_name": language.native_name,
                        "translation_exists": translation is not None,
                        "missing_fields": missing_fields,
                    })

            for category in categories:
                translation = category_translation_maps[category.pk].get(language.id)
                missing_fields = []

                if translation is None or _is_empty(translation.name):
                    missing_fields.append("name")
                    language_missing_category_names += 1
                    missing_category_names += 1

                if missing_fields:
                    language_incomplete_translations += 1
                    incomplete_items.append({
                        "id": f"category:{category.pk}:{language.code}",
                        "entity_type": "category",
                        "entity_id": category.pk,
                        "entity_name": category_names[category.pk],
                        "slug": category.slug,
                        "language_code": language.code,
                        "language_name": language.name,
                        "language_native_name": language.native_name,
                        "translation_exists": translation is not None,
                        "missing_fields": missing_fields,
                    })

            required_fields = len(products) * 2 + len(categories)
            language_missing_fields = (
                language_missing_product_names
                + language_missing_product_descriptions
                + language_missing_category_names
            )
            language_summaries.append({
                "code": language.code,
                "name": language.name,
                "native_name": language.native_name,
                "is_active": language.is_active,
                "is_default": language.code == default_language_code,
                "products_count": len(products),
                "categories_count": len(categories),
                "required_fields": required_fields,
                "missing_fields": language_missing_fields,
                "missing_product_names": language_missing_product_names,
                "missing_product_descriptions": language_missing_product_descriptions,
                "missing_category_names": language_missing_category_names,
                "incomplete_translations": language_incomplete_translations,
                "completion_percentage": self._percentage(
                    required_fields - language_missing_fields,
                    required_fields,
                ),
            })

        required_fields = sum(item["required_fields"] for item in language_summaries)
        total_missing_fields = sum(item["missing_fields"] for item in language_summaries)

        return Response({
            "summary": {
                "products_count": len(products),
                "categories_count": len(categories),
                "languages_count": len(languages),
                "checked_translations": len(languages) * (len(products) + len(categories)),
                "incomplete_translations": len(incomplete_items),
                "required_fields": required_fields,
                "missing_fields": total_missing_fields,
                "missing_product_names": missing_product_names,
                "missing_product_descriptions": missing_product_descriptions,
                "missing_category_names": missing_category_names,
                "completion_percentage": self._percentage(
                    required_fields - total_missing_fields,
                    required_fields,
                ),
            },
            "languages": language_summaries,
            "items": incomplete_items,
        })

    @staticmethod
    def _percentage(completed, total):
        if total == 0:
            return 100
        return round((completed / total) * 100)
