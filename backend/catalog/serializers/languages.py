"""Serializers for managing catalog languages."""

from django.db.models import Max
from django.utils.translation import gettext_lazy as _
from rest_framework import serializers

from catalog.models import CatalogLanguage, LANGUAGE_CODE_REGEX, normalize_language_code


class CatalogLanguageCodeField(serializers.SlugRelatedField):
    """Accept language codes in canonical lowercase form and serialize as a code."""

    def to_internal_value(self, data):
        if isinstance(data, str):
            data = normalize_language_code(data)
        return super().to_internal_value(data)


class CatalogLanguageSerializer(serializers.ModelSerializer):
    code = serializers.CharField(max_length=35)
    sort_order = serializers.IntegerField(required=False, min_value=0, max_value=32767)
    is_default = serializers.SerializerMethodField()
    is_required = serializers.SerializerMethodField()

    class Meta:
        model = CatalogLanguage
        fields = (
            "id", "code", "name", "native_name", "is_active", "is_default",
            "is_required", "sort_order", "created_at", "updated_at",
        )
        read_only_fields = ("id", "is_default", "is_required", "created_at", "updated_at")

    def get_fields(self):
        fields = super().get_fields()
        if self.instance is not None:
            fields["code"].read_only = True
        return fields

    def validate_code(self, value):
        value = normalize_language_code(value)
        if not LANGUAGE_CODE_REGEX.fullmatch(value):
            raise serializers.ValidationError(_("Вкажіть коректний код мови, наприклад uk, en або pt-br."))
        if CatalogLanguage.objects.filter(code=value).exists():
            raise serializers.ValidationError(_("Мова з таким кодом уже існує."))
        return value

    def validate_name(self, value):
        value = value.strip()
        if not value:
            raise serializers.ValidationError(_("Вкажіть назву мови."))
        return value

    def validate_native_name(self, value):
        value = value.strip()
        if not value:
            raise serializers.ValidationError(_("Вкажіть назву мови рідною мовою."))
        return value

    def validate_is_active(self, value):
        if self.instance and self.instance.is_required and not value:
            if self.instance.is_default:
                message = _("Мову за замовчуванням не можна вимкнути.")
            else:
                message = _("Мову, налаштовану в інтерфейсі, не можна вимкнути.")
            raise serializers.ValidationError(message)
        return value

    def get_is_default(self, instance):
        return instance.is_default

    def get_is_required(self, instance):
        return instance.is_required

    def create(self, validated_data):
        if "sort_order" not in validated_data:
            current_max = CatalogLanguage.objects.aggregate(value=Max("sort_order"))["value"]
            next_order = (current_max if current_max is not None else -1) + 1
            if next_order > 32767:
                raise serializers.ValidationError({
                    "sort_order": _("Досягнуто максимальної кількості мов каталогу.")
                })
            validated_data["sort_order"] = next_order
        return super().create(validated_data)
