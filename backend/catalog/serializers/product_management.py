"""Administrative product writes, including transactional gallery/variant sync."""

import json
from django.db import transaction
from django.utils.translation import gettext_lazy as _
from rest_framework import serializers

from catalog.models import Category, Product, ProductImage, ProductTranslation, ProductVariant
from .common import (
    MAX_IMAGE_SIZE,
    MAX_PRODUCT_IMAGES,
    LocalizedCatalogRepresentationMixin,
    _translated_text,
    _upsert_translations,
    absolute_media_url,
    extract_translation_payload,
    validate_translation_input,
)
from .products import ProductImageSerializer, ProductVariantSerializer
from .translations import ProductTranslationSerializer


class ProductManagementSerializer(LocalizedCatalogRepresentationMixin, serializers.ModelSerializer):
    name = serializers.CharField(required=False, write_only=True, max_length=150, allow_blank=False)
    description = serializers.CharField(required=False, write_only=True, allow_blank=False, trim_whitespace=True)
    translations = ProductTranslationSerializer(many=True, required=False)
    categories = serializers.PrimaryKeyRelatedField(many=True, queryset=Category.objects.all(), required=True)
    category_names = serializers.SerializerMethodField()
    category_name = serializers.SerializerMethodField()
    image = serializers.ImageField(write_only=True, required=False, allow_null=True)
    clear_image = serializers.BooleanField(write_only=True, required=False, default=False)
    image_url = serializers.SerializerMethodField()
    images = serializers.SerializerMethodField()
    variants = ProductVariantSerializer(many=True, required=False)
    gallery_files = serializers.ListField(
        child=serializers.ImageField(),
        write_only=True,
        required=False,
        allow_empty=True,
    )
    gallery_order = serializers.JSONField(write_only=True, required=False)

    class Meta:
        model = Product
        fields = (
            "id",
            "name",
            "description",
            "price",
            "categories",
            "category_names",
            "category_name",
            "image",
            "image_url",
            "images",
            "variants",
            "gallery_files",
            "gallery_order",
            "clear_image",
            "translations",
        )
        read_only_fields = ("id", "category_names", "category_name", "image_url", "images")
        extra_kwargs = {"price": {"required": False}}

    def to_internal_value(self, data):
        # Convert multipart QueryDict to a plain mapping so DRF treats the JSON
        # strings below as nested values instead of HTML-style indexed lists.
        if hasattr(data, "getlist"):
            mutable_data = {}
            for key in data.keys():
                values = data.getlist(key)
                mutable_data[key] = values if key == "gallery_files" else (values[-1] if values else None)
        else:
            mutable_data = dict(data)

        for field_name in ("variants", "gallery_order", "categories", "translations"):
            value = mutable_data.get(field_name)
            if isinstance(value, str):
                try:
                    mutable_data[field_name] = json.loads(value)
                except (TypeError, ValueError):
                    raise serializers.ValidationError({field_name: _("Некоректні структуровані дані.")})
        return super().to_internal_value(mutable_data)

    def validate_categories(self, value):
        if not value:
            raise serializers.ValidationError(_("Оберіть щонайменше одну категорію."))
        category_ids = [category.pk for category in value]
        if len(category_ids) != len(set(category_ids)):
            raise serializers.ValidationError(_("Категорію не можна вибирати двічі."))
        return value

    def get_category_names(self, instance):
        language_code = self.get_catalog_language_code()
        return [_translated_text(category, language_code, "name") for category in instance.categories.all()]

    def get_category_name(self, instance):
        return ", ".join(self.get_category_names(instance))

    def validate_price(self, value):
        if value <= 0:
            raise serializers.ValidationError(_("Ціна має бути більшою за нуль."))
        return value

    def validate_image(self, value):
        if value and value.size > MAX_IMAGE_SIZE:
            raise serializers.ValidationError(_("Зображення не може перевищувати 5 МБ."))
        return value

    def validate_gallery_files(self, files):
        for image in files:
            if image.size > MAX_IMAGE_SIZE:
                raise serializers.ValidationError(_("Кожне зображення не може перевищувати 5 МБ."))
        return files

    def validate(self, attrs):
        validate_translation_input(
            serializer=self,
            attrs=attrs,
            description_required_for_default=True,
            entity_label=_("товару"),
        )

        variants = attrs.get("variants", serializers.empty)
        if variants is not serializers.empty:
            submitted_ids = [item.get("id") for item in variants if item.get("id") is not None]
            if len(submitted_ids) != len(set(submitted_ids)):
                raise serializers.ValidationError({"variants": _("Один варіант не можна передавати двічі.")})
            if self.instance is None and submitted_ids:
                raise serializers.ValidationError({
                    "variants": _("Новий товар не може посилатися на наявні варіанти.")
                })
            if self.instance is not None:
                current_ids = set(self.instance.variants.values_list("id", flat=True))
                if any(variant_id not in current_ids for variant_id in submitted_ids):
                    raise serializers.ValidationError({"variants": _("Один із варіантів належить іншому товару.")})
            if variants and not any(item.get("is_active", True) for item in variants):
                raise serializers.ValidationError({
                    "variants": _("Залиште щонайменше один доступний варіант фасування.")
                })

        gallery_order = attrs.get("gallery_order", serializers.empty)
        gallery_files = attrs.get("gallery_files", [])
        if gallery_order is not serializers.empty:
            if not isinstance(gallery_order, list):
                raise serializers.ValidationError({
                    "gallery_order": _("Галерея має бути списком зображень.")
                })
            if len(gallery_order) > MAX_PRODUCT_IMAGES:
                raise serializers.ValidationError({
                    "gallery_order": _("До одного товару можна додати не більше 10 зображень.")
                })

            current_photo_ids = set()
            if self.instance is not None:
                current_photo_ids = set(self.instance.gallery_images.values_list("id", flat=True))

            has_legacy_file = bool(self.instance and self.instance.image and self.instance.image.name)
            has_legacy_url = bool(self.instance and self.instance.image_url)
            existing_ids = []
            upload_indices = []
            legacy_types = []
            for item in gallery_order:
                if not isinstance(item, dict):
                    raise serializers.ValidationError({
                        "gallery_order": _("Некоректний елемент галереї.")
                    })
                kinds = sum(key in item for key in ("id", "upload_index", "legacy_type"))
                if kinds != 1:
                    raise serializers.ValidationError({
                        "gallery_order": _(
                            "Кожне фото має бути наявним, новим або успадкованим з попередньої версії."
                        )
                    })
                if "id" in item:
                    try:
                        existing_ids.append(int(item["id"]))
                    except (TypeError, ValueError):
                        raise serializers.ValidationError({"gallery_order": _("Некоректний ідентифікатор фото.")})
                elif "upload_index" in item:
                    try:
                        upload_indices.append(int(item["upload_index"]))
                    except (TypeError, ValueError):
                        raise serializers.ValidationError({"gallery_order": _("Некоректний індекс нового фото.")})
                else:
                    legacy_type = item.get("legacy_type")
                    if legacy_type not in ("file", "url"):
                        raise serializers.ValidationError({"gallery_order": _("Невідомий тип старого зображення.")})
                    if legacy_type == "file" and not has_legacy_file:
                        raise serializers.ValidationError({
                            "gallery_order": _("Старий файл зображення вже недоступний.")
                        })
                    if legacy_type == "url" and not has_legacy_url:
                        raise serializers.ValidationError({
                            "gallery_order": _("Старе посилання на зображення вже недоступне.")
                        })
                    legacy_types.append(legacy_type)

            if len(existing_ids) != len(set(existing_ids)):
                raise serializers.ValidationError({"gallery_order": _("Фото не можна додавати до галереї двічі.")})
            if self.instance is None and existing_ids:
                raise serializers.ValidationError({
                    "gallery_order": _("Для нового товару не можна передавати чужі фото.")
                })
            if any(image_id not in current_photo_ids for image_id in existing_ids):
                raise serializers.ValidationError({
                    "gallery_order": _("Одне з фото належить іншому товару або вже видалене.")
                })
            if len(upload_indices) != len(set(upload_indices)):
                raise serializers.ValidationError({"gallery_order": _("Нове фото не можна додавати двічі.")})
            if sorted(upload_indices) != list(range(len(gallery_files))):
                if gallery_files or upload_indices:
                    raise serializers.ValidationError({
                        "gallery_order": _("Не всі завантажені файли присутні в порядку галереї.")
                    })
            if legacy_types.count("file") > 1 or legacy_types.count("url") > 1:
                raise serializers.ValidationError({"gallery_order": _("Старе зображення не можна додавати двічі.")})
        elif self.instance is not None and gallery_files:
            current_count = self.instance.gallery_images.count()
            current_count += int(bool(self.instance.image and self.instance.image.name))
            current_count += int(bool(self.instance.image_url))
            if current_count + len(gallery_files) > MAX_PRODUCT_IMAGES:
                raise serializers.ValidationError({
                    "gallery_files": _("До одного товару можна додати не більше 10 зображень.")
                })
        elif self.instance is None and len(gallery_files) > MAX_PRODUCT_IMAGES:
            raise serializers.ValidationError({
                "gallery_files": _("До одного товару можна додати не більше 10 зображень.")
            })

        if "price" not in attrs and (variants is serializers.empty or not variants) and self.instance is None:
            raise serializers.ValidationError({"price": _("Вкажіть ціну або додайте варіант фасування з ціною.")})
        if variants is not serializers.empty and variants:
            cheapest_price = min(item["price"] for item in variants if item.get("is_active", True)) if any(
                item.get("is_active", True) for item in variants
            ) else min(item["price"] for item in variants)
            attrs["price"] = cheapest_price

        return attrs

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
        photo_records = list(instance.gallery_images.all())
        result = list(ProductImageSerializer(photo_records, many=True, context=self.context).data)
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
                existing_urls.add(legacy_url)
        if result and not any(item.get("is_primary") for item in result):
            result[0]["is_primary"] = True
        return result

    def to_representation(self, instance):
        representation = super().to_representation(instance)
        representation["price"] = str(instance.lowest_active_price)
        return representation

    def _sync_variants(self, product, variants_data):
        existing = {variant.id: variant for variant in product.variants.all()}
        retained_ids = set()
        for order, item in enumerate(variants_data):
            values = dict(item)
            variant_id = values.pop("id", None)
            values["sort_order"] = order
            if variant_id is not None:
                variant = existing[variant_id]
                for field_name, value in values.items():
                    setattr(variant, field_name, value)
                variant.save()
                retained_ids.add(variant_id)
            else:
                ProductVariant.objects.create(product=product, **values)
        for variant_id, variant in existing.items():
            if variant_id not in retained_ids:
                variant.delete()
        active_variants = product.variants.filter(is_active=True).order_by("price", "sort_order", "id")
        cheapest = active_variants.first() or product.variants.order_by("price", "sort_order", "id").first()
        if cheapest and product.price != cheapest.price:
            product.price = cheapest.price
            product.save(update_fields=("price",))

    def _sync_gallery(self, product, gallery_order, gallery_files):
        existing_photos = {photo.id: photo for photo in product.gallery_images.all()}
        kept_existing_ids = set()
        legacy_file = product.image
        legacy_url = product.image_url
        legacy_file_name = legacy_file.name if legacy_file and legacy_file.name else ""
        legacy_file_included = any(item.get("legacy_type") == "file" for item in gallery_order)
        any_primary = any(bool(item.get("is_primary")) for item in gallery_order)
        primary_index = next((i for i, item in enumerate(gallery_order) if item.get("is_primary")), 0)

        for order, item in enumerate(gallery_order):
            is_primary = (order == primary_index) if gallery_order else False
            if "id" in item:
                photo_id = int(item["id"])
                photo = existing_photos[photo_id]
                photo.sort_order = order
                photo.is_primary = is_primary
                photo.save(update_fields=("sort_order", "is_primary"))
                kept_existing_ids.add(photo_id)
            elif item.get("legacy_type") == "file":
                if legacy_file_name:
                    ProductImage.objects.create(
                        product=product,
                        image=legacy_file_name,
                        sort_order=order,
                        is_primary=is_primary,
                    )
            elif item.get("legacy_type") == "url":
                if legacy_url:
                    ProductImage.objects.create(
                        product=product,
                        external_url=legacy_url,
                        sort_order=order,
                        is_primary=is_primary,
                    )
            elif "upload_index" in item:
                upload_index = int(item["upload_index"])
                ProductImage.objects.create(
                    product=product,
                    image=gallery_files[upload_index],
                    sort_order=order,
                    is_primary=is_primary,
                )

        for photo_id, photo in existing_photos.items():
            if photo_id not in kept_existing_ids:
                photo.delete()

        if legacy_file and legacy_file.name:
            product.image = None
            product.save(update_fields=("image",))
            if not legacy_file_included:
                legacy_file.delete(save=False)
        if legacy_url:
            product.image_url = ""
            product.save(update_fields=("image_url",))

        # A product with no gallery photos can still use the old fields for
        # older API clients; the next gallery save migrates or clears them.
        if not any_primary and gallery_order:
            first_photo = product.gallery_images.order_by("sort_order", "id").first()
            if first_photo and not first_photo.is_primary:
                first_photo.is_primary = True
                first_photo.save(update_fields=("is_primary",))

    def _translation_payload(self, validated_data, instance=None):
        return extract_translation_payload(
            validated_data=validated_data,
            instance=instance,
            translation_model=ProductTranslation,
            owner_field="product",
        )

    @transaction.atomic
    def create(self, validated_data):
        translations_data = self._translation_payload(validated_data)
        variants_data = validated_data.pop("variants", [])
        gallery_order = validated_data.pop("gallery_order", serializers.empty)
        gallery_files = validated_data.pop("gallery_files", [])
        validated_data.pop("clear_image", None)
        if variants_data:
            active_prices = [item["price"] for item in variants_data if item.get("is_active", True)]
            prices = active_prices or [item["price"] for item in variants_data]
            validated_data["price"] = min(prices)
        product = super().create(validated_data)
        _upsert_translations(product, ProductTranslation, "product", translations_data)
        if variants_data:
            self._sync_variants(product, variants_data)
        if gallery_order is not serializers.empty:
            self._sync_gallery(product, gallery_order, gallery_files)
        elif gallery_files:
            default_order = [{"upload_index": index, "is_primary": index == 0} for index in range(len(gallery_files))]
            self._sync_gallery(product, default_order, gallery_files)
        return product

    @transaction.atomic
    def update(self, instance, validated_data):
        translations_data = self._translation_payload(validated_data, instance=instance)
        variants_data = validated_data.pop("variants", serializers.empty)
        gallery_order = validated_data.pop("gallery_order", serializers.empty)
        gallery_files = validated_data.pop("gallery_files", [])
        clear_image = validated_data.pop("clear_image", False)
        incoming_image = validated_data.pop("image", serializers.empty)
        old_image = instance.image

        if clear_image:
            validated_data["image"] = None
            validated_data["image_url"] = ""
        elif incoming_image is not serializers.empty:
            validated_data["image"] = incoming_image
            validated_data["image_url"] = ""

        updated = super().update(instance, validated_data)
        _upsert_translations(updated, ProductTranslation, "product", translations_data)
        if old_image and old_image.name:
            image_replaced = incoming_image is not serializers.empty and incoming_image is not None
            if clear_image or (image_replaced and old_image.name != getattr(updated.image, "name", None)):
                old_image.delete(save=False)

        if variants_data is not serializers.empty:
            self._sync_variants(updated, variants_data)
        if gallery_order is not serializers.empty:
            self._sync_gallery(updated, gallery_order, gallery_files)
        elif gallery_files:
            current_count = updated.gallery_images.count()
            default_order = [
                {"id": photo.id, "is_primary": photo.is_primary}
                for photo in updated.gallery_images.order_by("sort_order", "id")
            ]
            default_order.extend(
                {
                    "upload_index": index,
                    "is_primary": not current_count and index == 0,
                }
                for index in range(len(gallery_files))
            )
            self._sync_gallery(updated, default_order, gallery_files)

        # The viewset prefetches related rows; clear that cache after creating,
        # updating, or deleting nested variants and gallery images.
        if hasattr(updated, "_prefetched_objects_cache"):
            updated._prefetched_objects_cache = {}
        return updated
