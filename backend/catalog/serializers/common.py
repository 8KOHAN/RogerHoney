"""Shared helpers for catalog input validation and localized representation."""

from django.conf import settings
from django.utils.text import slugify
from django.utils.translation import gettext_lazy as _
from rest_framework import serializers

from catalog.localization import get_requested_catalog_language_code
from catalog.models import CatalogLanguage, normalize_language_code


MAX_PRODUCT_IMAGES = 10
MAX_IMAGE_SIZE = 5 * 1024 * 1024


_UKRAINIAN_SLUG_MAP = str.maketrans({
    "а": "a", "б": "b", "в": "v", "г": "h", "ґ": "g", "д": "d",
    "е": "e", "є": "ye", "ж": "zh", "з": "z", "и": "y", "і": "i",
    "ї": "yi", "й": "i", "к": "k", "л": "l", "м": "m", "н": "n",
    "о": "o", "п": "p", "р": "r", "с": "s", "т": "t", "у": "u",
    "ф": "f", "х": "kh", "ц": "ts", "ч": "ch", "ш": "sh", "щ": "shch",
    "ь": "", "ю": "yu", "я": "ya",
})


def category_slug_from_name(name):
    transliterated = (name or "").lower().translate(_UKRAINIAN_SLUG_MAP)
    return slugify(transliterated) or "category"


def absolute_media_url(request, value):
    if not value:
        return ""
    if request and value.startswith("/"):
        return request.build_absolute_uri(value)
    return value


def _translation_for(instance, language_code):
    return instance.get_translation(language_code) if instance is not None else None


def _translated_text(instance, language_code, field_name):
    """Return a field translation, falling back independently per field.

    A partially translated record may already have a localized name while its
    description is still empty. In that case, preserve useful default-language
    content instead of returning an empty string for the entire field.
    """
    translation = _translation_for(instance, language_code)
    if translation is None:
        return ""

    value = getattr(translation, field_name, "")
    if value:
        return value

    default_code = normalize_language_code(
        getattr(settings, "CATALOG_DEFAULT_LANGUAGE", "uk")
    )
    if translation.language.code == default_code:
        return value

    fallback = _translation_for(instance, default_code)
    return getattr(fallback, field_name, "") if fallback is not None else value


def _upsert_translations(instance, model, owner_field, translations_data):
    """Create or update only the translation rows explicitly supplied by the caller."""
    for item in translations_data:
        values = dict(item)
        language = values.pop("language")
        should_delete = values.pop("delete", False)
        if should_delete:
            model.objects.filter(**{owner_field: instance, "language": language}).delete()
            continue
        model.objects.update_or_create(
            **{owner_field: instance, "language": language},
            defaults=values,
        )


def _find_legacy_translation(instance, model, owner_field, language):
    if instance is None:
        return None
    return model.objects.filter(**{owner_field: instance, "language": language}).first()


def _get_or_create_active_default_language():
    """Ensure legacy single-language form submissions have a writable language."""
    default_code = normalize_language_code(
        getattr(settings, "CATALOG_DEFAULT_LANGUAGE", "uk")
    )
    configured_names = dict(getattr(settings, "LANGUAGES", ()))
    display_name = configured_names.get(default_code, default_code)
    language, _created = CatalogLanguage.objects.get_or_create(
        code=default_code,
        defaults={
            "name": display_name,
            "native_name": display_name,
            "is_active": True,
        },
    )
    if not language.is_active:
        language.is_active = True
        language.save(update_fields=("is_active", "updated_at"))
    return language


def validate_translation_input(serializer, attrs, description_required_for_default, entity_label):
    translations = attrs.get("translations", serializers.empty)
    has_legacy_fields = "name" in attrs or "description" in attrs
    default_code = normalize_language_code(
        getattr(settings, "CATALOG_DEFAULT_LANGUAGE", "uk")
    )

    if translations is not serializers.empty:
        if has_legacy_fields:
            raise serializers.ValidationError(_(
                "Надішліть або поля поточної мови, або список translations, але не обидва варіанти одночасно."
            ))

        codes = [item["language"].code for item in translations]
        if len(codes) != len(set(codes)):
            raise serializers.ValidationError({"translations": _("Мову не можна передавати двічі.")})

        existing_codes = set()
        if serializer.instance is not None:
            existing_codes = set(serializer.instance.translations.values_list("language__code", flat=True))

        for item in translations:
            code = item["language"].code
            if item.get("delete"):
                if serializer.instance is None:
                    raise serializers.ValidationError({
                        "translations": _("Не можна видаляти переклад під час створення нового запису.")
                    })
                if code == default_code:
                    raise serializers.ValidationError({
                        "translations": _("Переклад мовою за замовчуванням не можна видалити.")
                    })
                continue
            if code not in existing_codes and not item.get("name"):
                raise serializers.ValidationError({
                    "translations": _("Для нового перекладу потрібно вказати назву.")
                })

        default_item = next((item for item in translations if item["language"].code == default_code), None)
        if serializer.instance is None:
            if default_item is None or default_item.get("delete") or not default_item.get("name"):
                message = _(
                    "Під час створення %(entity)s обов'язково додайте переклад мовою за замовчуванням (%(language_code)s)."
                ) % {"entity": entity_label, "language_code": default_code}
                raise serializers.ValidationError({"translations": message})
            if description_required_for_default and not str(default_item.get("description", "")).strip():
                raise serializers.ValidationError({
                    "translations": _("Для перекладу мовою за замовчуванням потрібно вказати непорожній опис.")
                })
        elif description_required_for_default and default_item is not None:
            if default_item.get("delete"):
                raise serializers.ValidationError({
                    "translations": _("Переклад мовою за замовчуванням не можна видалити.")
                })
            if "description" in default_item and not str(default_item.get("description", "")).strip():
                raise serializers.ValidationError({
                    "translations": _("Опис мовою за замовчуванням не може бути порожнім.")
                })
        return

    if serializer.instance is None:
        if "name" not in attrs:
            raise serializers.ValidationError({"name": _("Це поле обов'язкове.")})
        if description_required_for_default and "description" not in attrs:
            raise serializers.ValidationError({"description": _("Це поле обов'язкове.")})


def extract_translation_payload(validated_data, instance, translation_model, owner_field):
    translations = validated_data.pop("translations", serializers.empty)
    name = validated_data.pop("name", serializers.empty)
    description = validated_data.pop("description", serializers.empty)
    if translations is not serializers.empty:
        return translations
    if name is serializers.empty and description is serializers.empty:
        return []

    # Legacy clients send top-level name/description fields. Keep their meaning
    # stable and independent of Accept-Language: these fields always edit the
    # configured default translation. New clients should use `translations`.
    language_code = normalize_language_code(
        getattr(settings, "CATALOG_DEFAULT_LANGUAGE", "uk")
    )
    language = _get_or_create_active_default_language()

    existing = _find_legacy_translation(instance, translation_model, owner_field, language)
    if name is serializers.empty:
        resolved_name = existing.name if existing else None
    else:
        resolved_name = name
    resolved_description = (
        existing.description if description is serializers.empty and existing
        else ("" if description is serializers.empty else description)
    )
    if not resolved_name:
        raise serializers.ValidationError({"name": _("Для цієї мови потрібно вказати назву.")})
    return [{"language": language, "name": resolved_name, "description": resolved_description}]


class LocalizedCatalogRepresentationMixin:
    """Keep stable top-level API fields while returning the requested translation."""

    def get_catalog_language_code(self):
        return get_requested_catalog_language_code(self.context.get("request"))

    def to_representation(self, instance):
        representation = super().to_representation(instance)
        language_code = self.get_catalog_language_code()
        representation["name"] = _translated_text(instance, language_code, "name")
        representation["description"] = _translated_text(instance, language_code, "description")
        return representation
