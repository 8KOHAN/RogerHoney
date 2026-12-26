import json
from decimal import Decimal

from django.utils.text import slugify
from rest_framework import serializers

from catalog.models import CatalogSettings, Category, Product, ProductComment, ProductImage, ProductVariant
from complaints.models import Complaint
from accounts.models import User
from localization import translate
from localization.serializers import JsonLocalizedModelSerializer


_UKRAINIAN_SLUG_MAP = str.maketrans({
    "а": "a", "б": "b", "в": "v", "г": "h", "ґ": "g", "д": "d",
    "е": "e", "є": "ye", "ж": "zh", "з": "z", "и": "y", "і": "i",
    "ї": "yi", "й": "i", "к": "k", "л": "l", "м": "m", "н": "n",
    "о": "o", "п": "p", "р": "r", "с": "s", "т": "t", "у": "u",
    "ф": "f", "х": "kh", "ц": "ts", "ч": "ch", "ш": "sh", "щ": "shch",
    "ь": "", "ю": "yu", "я": "ya",
})


MAX_PRODUCT_IMAGES = 10
MAX_IMAGE_SIZE = 5 * 1024 * 1024


def category_slug_from_name(name):
    transliterated = (name or "").lower().translate(_UKRAINIAN_SLUG_MAP)
    return slugify(transliterated) or "category"


def absolute_media_url(request, value):
    if not value:
        return ""
    if request and value.startswith("/"):
        return request.build_absolute_uri(value)
    return value


class CategorySerializer(JsonLocalizedModelSerializer):
    slug = serializers.SlugField(required=False, allow_blank=True)

    class Meta:
        model = Category
        fields = ("id", "name", "slug", "description", "parent")
        read_only_fields = ("id",)

    def validate_slug(self, value):
        if value:
            existing = Category.objects.filter(slug=value)
            if self.instance is not None:
                existing = existing.exclude(pk=self.instance.pk)
            if existing.exists():
                raise serializers.ValidationError(translate("catalog.slug_taken"))
        return value

    def _ensure_unique_slug(self, validated_data, instance=None):
        if instance is not None and "slug" not in validated_data:
            validated_data["slug"] = instance.slug
            return validated_data

        slug = (validated_data.get("slug") or "").strip()
        if slug:
            validated_data["slug"] = slug
            return validated_data

        name = validated_data.get("name") or getattr(instance, "name", "category")
        base_slug = category_slug_from_name(name)
        slug = base_slug
        suffix = 2
        existing = Category.objects.all()
        if instance is not None:
            existing = existing.exclude(pk=instance.pk)
        while existing.filter(slug=slug).exists():
            slug = f"{base_slug}-{suffix}"
            suffix += 1
        validated_data["slug"] = slug
        return validated_data

    def create(self, validated_data):
        return super().create(self._ensure_unique_slug(validated_data))

    def update(self, instance, validated_data):
        return super().update(instance, self._ensure_unique_slug(validated_data, instance))

    def validate_parent(self, parent):
        instance = getattr(self, "instance", None)
        ancestor = parent
        while instance and ancestor is not None:
            if ancestor.pk == instance.pk:
                raise serializers.ValidationError(translate("catalog.parent_cycle"))
            ancestor = ancestor.parent
        return parent


class ProductVariantSerializer(JsonLocalizedModelSerializer):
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
            raise serializers.ValidationError(translate("catalog.unit_required"))
        return value


class ProductImageSerializer(JsonLocalizedModelSerializer):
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


class ProductSerializer(JsonLocalizedModelSerializer):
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

        for field_name in ("variants", "gallery_order", "categories"):
            value = mutable_data.get(field_name)
            if isinstance(value, str):
                try:
                    mutable_data[field_name] = json.loads(value)
                except (TypeError, ValueError):
                    raise serializers.ValidationError({field_name: translate("catalog.structured_data_invalid")})
        return super().to_internal_value(mutable_data)

    def validate_categories(self, value):
        if not value:
            raise serializers.ValidationError(translate("catalog.category_required"))
        category_ids = [category.pk for category in value]
        if len(category_ids) != len(set(category_ids)):
            raise serializers.ValidationError(translate("catalog.category_duplicate"))
        return value

    def get_category_names(self, instance):
        return [category.name for category in instance.categories.all()]

    def get_category_name(self, instance):
        return ", ".join(self.get_category_names(instance))

    def validate_price(self, value):
        if value <= 0:
            raise serializers.ValidationError(translate("catalog.price_must_be_positive"))
        return value

    def validate_image(self, value):
        if value and value.size > MAX_IMAGE_SIZE:
            raise serializers.ValidationError(translate("catalog.image_too_large"))
        return value

    def validate_gallery_files(self, files):
        for image in files:
            if image.size > MAX_IMAGE_SIZE:
                raise serializers.ValidationError(translate("catalog.each_image_too_large"))
        return files

    def validate(self, attrs):
        variants = attrs.get("variants", serializers.empty)
        if variants is not serializers.empty:
            submitted_ids = [item.get("id") for item in variants if item.get("id") is not None]
            if len(submitted_ids) != len(set(submitted_ids)):
                raise serializers.ValidationError({"variants": translate("catalog.variant_duplicate")})
            if self.instance is None and submitted_ids:
                raise serializers.ValidationError({"variants": translate("catalog.variant_existing_on_create")})
            if self.instance is not None:
                current_ids = set(self.instance.variants.values_list("id", flat=True))
                if any(variant_id not in current_ids for variant_id in submitted_ids):
                    raise serializers.ValidationError({"variants": translate("catalog.variant_belongs_to_another_product")})
            if variants and not any(item.get("is_active", True) for item in variants):
                raise serializers.ValidationError({"variants": translate("catalog.active_variant_required")})

        gallery_order = attrs.get("gallery_order", serializers.empty)
        gallery_files = attrs.get("gallery_files", [])
        if gallery_order is not serializers.empty:
            if not isinstance(gallery_order, list):
                raise serializers.ValidationError({"gallery_order": translate("catalog.gallery_list_required")})
            if len(gallery_order) > MAX_PRODUCT_IMAGES:
                raise serializers.ValidationError({"gallery_order": translate("catalog.gallery_limit")})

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
                    raise serializers.ValidationError({"gallery_order": translate("catalog.gallery_item_invalid")})
                kinds = sum(key in item for key in ("id", "upload_index", "legacy_type"))
                if kinds != 1:
                    raise serializers.ValidationError({"gallery_order": translate("catalog.gallery_item_kind_invalid")})
                if "id" in item:
                    try:
                        existing_ids.append(int(item["id"]))
                    except (TypeError, ValueError):
                        raise serializers.ValidationError({"gallery_order": translate("catalog.gallery_id_invalid")})
                elif "upload_index" in item:
                    try:
                        upload_indices.append(int(item["upload_index"]))
                    except (TypeError, ValueError):
                        raise serializers.ValidationError({"gallery_order": translate("catalog.gallery_upload_index_invalid")})
                else:
                    legacy_type = item.get("legacy_type")
                    if legacy_type not in ("file", "url"):
                        raise serializers.ValidationError({"gallery_order": translate("catalog.gallery_legacy_type_invalid")})
                    if legacy_type == "file" and not has_legacy_file:
                        raise serializers.ValidationError({"gallery_order": translate("catalog.gallery_legacy_file_unavailable")})
                    if legacy_type == "url" and not has_legacy_url:
                        raise serializers.ValidationError({"gallery_order": translate("catalog.gallery_legacy_url_unavailable")})
                    legacy_types.append(legacy_type)

            if len(existing_ids) != len(set(existing_ids)):
                raise serializers.ValidationError({"gallery_order": translate("catalog.gallery_item_duplicate")})
            if self.instance is None and existing_ids:
                raise serializers.ValidationError({"gallery_order": translate("catalog.gallery_existing_on_create")})
            if any(image_id not in current_photo_ids for image_id in existing_ids):
                raise serializers.ValidationError({"gallery_order": translate("catalog.gallery_photo_unavailable")})
            if len(upload_indices) != len(set(upload_indices)):
                raise serializers.ValidationError({"gallery_order": translate("catalog.gallery_upload_duplicate")})
            if sorted(upload_indices) != list(range(len(gallery_files))):
                if gallery_files or upload_indices:
                    raise serializers.ValidationError({"gallery_order": translate("catalog.gallery_uploads_in_order_missing")})
            if legacy_types.count("file") > 1 or legacy_types.count("url") > 1:
                raise serializers.ValidationError({"gallery_order": translate("catalog.gallery_legacy_duplicate")})
        elif self.instance is not None and gallery_files:
            current_count = self.instance.gallery_images.count()
            current_count += int(bool(self.instance.image and self.instance.image.name))
            current_count += int(bool(self.instance.image_url))
            if current_count + len(gallery_files) > MAX_PRODUCT_IMAGES:
                raise serializers.ValidationError({"gallery_files": translate("catalog.gallery_limit")})
        elif self.instance is None and len(gallery_files) > MAX_PRODUCT_IMAGES:
            raise serializers.ValidationError({"gallery_files": translate("catalog.gallery_limit")})

        if "price" not in attrs and (variants is serializers.empty or not variants) and self.instance is None:
            raise serializers.ValidationError({"price": translate("catalog.price_or_variant_required")})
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

    def create(self, validated_data):
        variants_data = validated_data.pop("variants", [])
        gallery_order = validated_data.pop("gallery_order", serializers.empty)
        gallery_files = validated_data.pop("gallery_files", [])
        validated_data.pop("clear_image", None)
        if variants_data:
            active_prices = [item["price"] for item in variants_data if item.get("is_active", True)]
            prices = active_prices or [item["price"] for item in variants_data]
            validated_data["price"] = min(prices)
        product = super().create(validated_data)
        if variants_data:
            self._sync_variants(product, variants_data)
        if gallery_order is not serializers.empty:
            self._sync_gallery(product, gallery_order, gallery_files)
        elif gallery_files:
            default_order = [{"upload_index": index, "is_primary": index == 0} for index in range(len(gallery_files))]
            self._sync_gallery(product, default_order, gallery_files)
        return product

    def update(self, instance, validated_data):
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
            default_order.extend({"upload_index": index, "is_primary": not current_count and index == 0} for index in range(len(gallery_files)))
            self._sync_gallery(updated, default_order, gallery_files)

        # The viewset prefetches related rows; clear that cache after creating,
        # updating, or deleting nested variants and gallery images.
        if hasattr(updated, "_prefetched_objects_cache"):
            updated._prefetched_objects_cache = {}
        return updated


class ComplaintSerializer(JsonLocalizedModelSerializer):
    class Meta:
        model = Complaint
        fields = ("id", "full_name", "email", "phone", "topic", "order_number", "message", "created_at")
        read_only_fields = ("id", "created_at")

    def validate_full_name(self, value):
        value = value.strip()
        if len(value) < 2:
            raise serializers.ValidationError(translate("complaints.name_too_short"))
        return value

    def validate_message(self, value):
        value = value.strip()
        if len(value) < 10:
            raise serializers.ValidationError(translate("complaints.message_too_short"))
        return value


class ProductCommentSerializer(JsonLocalizedModelSerializer):
    product_id = serializers.IntegerField(source="product.id", read_only=True)
    product_name = serializers.CharField(source="product.name", read_only=True)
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
    text = serializers.CharField(max_length=2000, trim_whitespace=True)

    class Meta:
        model = ProductComment
        fields = (
            "id", "product_id", "product_name", "author_id", "author_name",
            "author_avatar_background", "author_avatar_letter", "author_role",
            "author_can_comment", "parent_id", "text", "created_at",
        )
        read_only_fields = (
            "id", "product_id", "product_name", "author_id", "author_name",
            "author_avatar_background", "author_avatar_letter", "author_role",
            "author_can_comment", "created_at",
        )

    def get_fields(self):
        fields = super().get_fields()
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
            raise serializers.ValidationError(translate("comments.reply_product_mismatch"))
        return parent

    def get_author_name(self, instance):
        return instance.author.first_name.strip() or instance.author.username

    def validate_text(self, value):
        value = value.strip()
        if len(value) < 2:
            raise serializers.ValidationError(translate("comments.text_too_short"))
        return value


class CommentPermissionUserSerializer(JsonLocalizedModelSerializer):
    display_name = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = ("id", "username", "first_name", "display_name", "can_comment")

    def get_display_name(self, instance):
        return instance.first_name.strip() or instance.username


class CatalogSettingsSerializer(JsonLocalizedModelSerializer):
    products_per_page = serializers.IntegerField(min_value=1, max_value=60)

    class Meta:
        model = CatalogSettings
        fields = ("products_per_page", "updated_at")
        read_only_fields = ("updated_at",)
