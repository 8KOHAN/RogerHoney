"""Read serializers and compact serializers for product sub-resources."""

from decimal import Decimal

from django.utils.translation import gettext_lazy as _
from rest_framework import serializers

from catalog.localization import get_requested_catalog_language_code
from catalog.models import Product, ProductImage, ProductVariant
from .common import _translated_text, absolute_media_url


class ProductVariantSerializer(serializers.ModelSerializer):
    id = serializers.IntegerField(required=False)
    amount = serializers.DecimalField(max_digits=10, decimal_places=3, min_value=Decimal("0.001"))
    unit = serializers.CharField(max_length=20, trim_whitespace=True)
    price = serializers.DecimalField(max_digits=10, decimal_places=2, min_value=Decimal("0.01"))
    sort_order = serializers.IntegerField(required=False, min_value=0)
    is_active = serializers.BooleanField(required=False, default=True)

    class Meta:
        model = ProductVariant
        fields = ("id", "amount", "unit", "price", "sort_order", "is_active")

    def validate_unit(self, value):
        value = value.strip()
        if not value:
            raise serializers.ValidationError(_("Вкажіть одиницю виміру: г, кг, мл, л, шт. тощо."))
        return value


class ProductImageSerializer(serializers.ModelSerializer):
    image_url = serializers.SerializerMethodField()

    class Meta:
        model = ProductImage
        fields = ("id", "image_url", "sort_order", "is_primary")
        read_only_fields = fields

    def get_image_url(self, instance):
        request = self.context.get("request")
        if instance.image and instance.image.name:
            return absolute_media_url(request, instance.image.url)
        return absolute_media_url(request, instance.external_url)


class ProductSerializer(serializers.ModelSerializer):
    name = serializers.SerializerMethodField()
    description = serializers.SerializerMethodField()
    categories = serializers.PrimaryKeyRelatedField(many=True, read_only=True)
    category_names = serializers.SerializerMethodField()
    category_name = serializers.SerializerMethodField()
    image_url = serializers.SerializerMethodField()
    images = serializers.SerializerMethodField()
    variants = ProductVariantSerializer(many=True, read_only=True)

    class Meta:
        model = Product
        fields = (
            "id", "name", "description", "price", "categories", "category_names",
            "category_name", "image_url", "images", "variants",
        )
        read_only_fields = fields

    def _localized_text(self, instance, field_name):
        request = self.context.get("request")
        language_code = get_requested_catalog_language_code(request)
        return _translated_text(instance, language_code, field_name)

    def get_name(self, instance):
        return self._localized_text(instance, "name")

    def get_description(self, instance):
        return self._localized_text(instance, "description")

    def get_category_names(self, instance):
        language_code = get_requested_catalog_language_code(self.context.get("request"))
        return [_translated_text(category, language_code, "name") for category in instance.categories.all()]

    def get_category_name(self, instance):
        return ", ".join(self.get_category_names(instance))

    def get_image_url(self, instance):
        request = self.context.get("request")
        photos = list(instance.gallery_images.all())
        primary = next((photo for photo in photos if photo.is_primary), None)
        first = primary or (photos[0] if photos else None)
        if first:
            if first.image and first.image.name:
                return absolute_media_url(request, first.image.url)
            if first.external_url:
                return absolute_media_url(request, first.external_url)
        if instance.image and instance.image.name:
            return absolute_media_url(request, instance.image.url)
        return absolute_media_url(request, instance.image_url)

    def get_images(self, instance):
        request = self.context.get("request")
        photos = list(instance.gallery_images.all())
        result = list(ProductImageSerializer(photos, many=True, context=self.context).data)
        existing_urls = {item.get("image_url") for item in result}

        if instance.image and instance.image.name:
            legacy_url = absolute_media_url(request, instance.image.url)
            if legacy_url not in existing_urls:
                result.append({
                    "id": None,
                    "image_url": legacy_url,
                    "sort_order": len(result),
                    "is_primary": not any(item.get("is_primary") for item in result),
                    "is_legacy": True,
                    "legacy_type": "file",
                })
                existing_urls.add(legacy_url)
        if instance.image_url:
            legacy_url = absolute_media_url(request, instance.image_url)
            if legacy_url not in existing_urls:
                result.append({
                    "id": None,
                    "image_url": legacy_url,
                    "sort_order": len(result),
                    "is_primary": not any(item.get("is_primary") for item in result),
                    "is_legacy": True,
                    "legacy_type": "url",
                })
        if result and not any(item.get("is_primary") for item in result):
            result[0]["is_primary"] = True
        return result

    def to_representation(self, instance):
        representation = super().to_representation(instance)
        representation["price"] = str(instance.lowest_active_price)
        return representation
