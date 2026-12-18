"""Serializers for customer support requests and their replies."""

from rest_framework import serializers

from complaints.models import Complaint, ComplaintReply
from localization import translate


class ComplaintSerializer(serializers.ModelSerializer):
    topic_display = serializers.CharField(source="get_topic_display", read_only=True)
    status_display = serializers.CharField(source="get_status_display", read_only=True)
    replies_count = serializers.IntegerField(read_only=True)
    last_reply_at = serializers.DateTimeField(read_only=True, allow_null=True)

    class Meta:
        model = Complaint
        fields = (
            "id",
            "full_name",
            "email",
            "phone",
            "topic",
            "topic_display",
            "order_number",
            "message",
            "status",
            "status_display",
            "created_at",
            "updated_at",
            "replies_count",
            "last_reply_at",
        )
        read_only_fields = (
            "id",
            "status",
            "status_display",
            "created_at",
            "updated_at",
            "replies_count",
            "last_reply_at",
        )

    def get_fields(self):
        """Hide internal status fields from create and detail responses.

        The administrator list and the dedicated status-update endpoint still
        expose status, which the support dashboard uses to manage requests.
        """
        fields = super().get_fields()
        view = self.context.get("view")
        action = getattr(view, "action", None)
        if action in {"create", "retrieve"}:
            fields.pop("status", None)
            fields.pop("status_display", None)
        return fields

    def validate_full_name(self, value):
        value = value.strip()
        if len(value) < 2:
            raise serializers.ValidationError(translate("complaints.name_too_short"))
        return value

    def validate_email(self, value):
        return value.strip().lower()

    def validate_phone(self, value):
        return value.strip()

    def validate_order_number(self, value):
        return value.strip()

    def validate_message(self, value):
        value = value.strip()
        if len(value) < 10:
            raise serializers.ValidationError(translate("complaints.message_too_short"))
        return value


class ComplaintStatusSerializer(serializers.ModelSerializer):
    class Meta:
        model = Complaint
        fields = ("status",)


class ComplaintReplySerializer(serializers.ModelSerializer):
    author_name = serializers.SerializerMethodField()
    message = serializers.CharField(trim_whitespace=True, min_length=2, max_length=5000)

    class Meta:
        model = ComplaintReply
        fields = (
            "id",
            "message",
            "author_name",
            "email_status",
            "email_error",
            "created_at",
        )
        read_only_fields = ("id", "author_name", "email_status", "email_error", "created_at")

    def get_author_name(self, instance):
        return instance.author.first_name.strip() or instance.author.username
