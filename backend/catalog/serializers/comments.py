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
    author_role = serializers.CharField(source="author.role", read_only=True)
    author_can_comment = serializers.BooleanField(source="author.can_comment", read_only=True)
    parent_id = serializers.PrimaryKeyRelatedField(
        source="parent",
        queryset=ProductComment.objects.select_related("product"),
        required=False,
        allow_null=True,
    )
    reply_to_id = serializers.PrimaryKeyRelatedField(
        source="reply_to",
        queryset=ProductComment.objects.select_related("product", "parent", "author"),
        required=False,
        allow_null=True,
    )
    reply_to_author_name = serializers.SerializerMethodField()
    reply_to_text = serializers.SerializerMethodField()
    reply_count = serializers.SerializerMethodField()
    text = serializers.CharField(max_length=2000, trim_whitespace=True)

    class Meta:
        model = ProductComment
        fields = (
            "id", "product_id", "product_name", "author_id", "author_name",
            "author_avatar_background", "author_avatar_letter", "author_role",
            "author_can_comment", "parent_id", "reply_to_id", "reply_to_author_name",
            "reply_to_text", "reply_count", "text", "created_at",
        )
        read_only_fields = (
            "id", "product_id", "product_name", "author_id", "author_name",
            "author_avatar_background", "author_avatar_letter", "author_role",
            "author_can_comment", "reply_to_author_name", "reply_to_text", "created_at",
        )

    def get_fields(self):
        fields = super().get_fields()
        if self.instance is not None:
            fields["parent_id"].read_only = True
            fields["reply_to_id"].read_only = True
        return fields

    def validate_parent_id(self, parent):
        if parent is None:
            return parent

        product = self.context.get("product")
        if product is None and self.instance is not None:
            product = self.instance.product
        if product is not None and parent.product_id != product.pk:
            raise serializers.ValidationError(_("Відповідь має стосуватися того самого товару."))
        if parent.parent_id is not None:
            raise serializers.ValidationError(
                _("Відповідати можна лише в гілці основного коментаря.")
            )
        return parent

    def validate_reply_to_id(self, reply_to):
        if reply_to is None:
            return reply_to

        product = self.context.get("product")
        if product is None and self.instance is not None:
            product = self.instance.product
        if product is not None and reply_to.product_id != product.pk:
            raise serializers.ValidationError(_("Повідомлення належить іншому товару."))
        return reply_to

    def validate(self, attrs):
        attrs = super().validate(attrs)
        parent = attrs.get("parent")
        reply_to = attrs.get("reply_to")

        if reply_to is not None:
            if parent is None:
                raise serializers.ValidationError({"parent_id": _("Для відповіді потрібно вказати гілку.")})
            if reply_to.pk != parent.pk and reply_to.parent_id != parent.pk:
                raise serializers.ValidationError(
                    {"reply_to_id": _("Можна відповідати лише на повідомлення з цієї гілки.")}
                )
        elif parent is not None:
            attrs["reply_to"] = parent

        return attrs

    def get_reply_count(self, instance):
        reply_counts = self.context.get("reply_counts")
        if reply_counts is not None:
            return reply_counts.get(instance.pk, 0)

        annotated_count = getattr(instance, "reply_count", None)
        if annotated_count is not None:
            return annotated_count
        return instance.replies.count()

    def get_product_name(self, instance):
        request = self.context.get("request")
        language_code = get_requested_catalog_language_code(request)
        translation = instance.product.get_translation(language_code)
        return translation.name if translation else ""

    def get_author_name(self, instance):
        return instance.author.first_name.strip() or instance.author.username

    def get_reply_to_author_name(self, instance):
        if instance.reply_to_id is None:
            return ""
        author = instance.reply_to.author
        return author.first_name.strip() or author.username

    def get_reply_to_text(self, instance):
        if instance.reply_to_id is None:
            return ""
        return instance.reply_to.text[:180]

    def validate_text(self, value):
        value = value.strip()
        if len(value) < 2:
            raise serializers.ValidationError(_("Коментар має містити щонайменше 2 символи."))
        return value
