from django.utils.text import slugify
from rest_framework import serializers

from apiaries.models import Apiary
from catalog.models import Category, Product
from complaints.models import Complaint
from journal.models import Article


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


class CategorySerializer(serializers.ModelSerializer):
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
                raise serializers.ValidationError("URL-код уже використовується.")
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
                raise serializers.ValidationError("Не можна створити циклічний зв'язок між категоріями.")
            ancestor = ancestor.parent
        return parent


class ProductSerializer(serializers.ModelSerializer):
    category_name = serializers.CharField(source="category.name", read_only=True)
    image = serializers.ImageField(write_only=True, required=False, allow_null=True)
    clear_image = serializers.BooleanField(write_only=True, required=False, default=False)
    image_url = serializers.SerializerMethodField()

    class Meta:
        model = Product
        fields = (
            "id",
            "name",
            "description",
            "price",
            "category",
            "category_name",
            "image",
            "image_url",
            "clear_image",
        )
        read_only_fields = ("id", "category_name", "image_url")

    def validate_price(self, value):
        if value <= 0:
            raise serializers.ValidationError("Ціна має бути більшою за нуль.")
        return value

    def validate_image(self, value):
        if value and value.size > 5 * 1024 * 1024:
            raise serializers.ValidationError("Зображення не може перевищувати 5 МБ.")
        return value

    def get_image_url(self, instance):
        request = self.context.get("request")
        if instance.image and instance.image.name:
            image_url = instance.image.url
        else:
            image_url = instance.image_url
        if not image_url:
            return ""
        if request and image_url.startswith("/"):
            return request.build_absolute_uri(image_url)
        return image_url

    def create(self, validated_data):
        validated_data.pop("clear_image", None)
        # New uploads replace legacy URL-only image references.
        if validated_data.get("image"):
            validated_data["image_url"] = ""
        return super().create(validated_data)

    def update(self, instance, validated_data):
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
        return updated


class ApiarySerializer(serializers.ModelSerializer):
    class Meta:
        model = Apiary
        fields = ("id", "name", "location", "description", "hive_count", "established_year")


class ArticleSerializer(serializers.ModelSerializer):
    class Meta:
        model = Article
        fields = ("id", "title", "slug", "excerpt", "content")


class ComplaintSerializer(serializers.ModelSerializer):
    class Meta:
        model = Complaint
        fields = ("id", "full_name", "email", "phone", "topic", "order_number", "message", "status", "created_at")
        read_only_fields = ("id", "status", "created_at")

    def validate_full_name(self, value):
        value = value.strip()
        if len(value) < 2:
            raise serializers.ValidationError("Вкажіть ім'я щонайменше з двох символів.")
        return value

    def validate_message(self, value):
        value = value.strip()
        if len(value) < 10:
            raise serializers.ValidationError("Опишіть ситуацію щонайменше 10 символами.")
        return value
