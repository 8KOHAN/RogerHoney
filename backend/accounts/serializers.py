"""Serializers for authentication and account profile endpoints."""

from django.contrib.auth import authenticate
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError as DjangoValidationError
from rest_framework import serializers
from rest_framework.exceptions import AuthenticationFailed, PermissionDenied

from localization import lazy_translate, translate
from localization.password_validators import localize_password_validation_message
from localization.serializers import JsonLocalizedModelSerializer, JsonLocalizedSerializer

from .models import User


class UserSerializer(JsonLocalizedModelSerializer):
    """Expose the public account fields expected by the frontend."""

    class Meta:
        model = User
        fields = (
            "id",
            "username",
            "email",
            "first_name",
            "last_name",
            "role",
            "loves_bees",
            "can_comment",
            "avatar_background",
            "avatar_letter",
        )
        read_only_fields = fields


class RegisterSerializer(JsonLocalizedSerializer):
    """Validate registration data and create a regular user account."""

    username = serializers.CharField(
        min_length=3,
        max_length=150,
        trim_whitespace=True,
        error_messages={
            "required": lazy_translate("auth.username.required"),
            "blank": lazy_translate("auth.username.blank"),
            "min_length": lazy_translate("auth.username.min_length"),
            "max_length": lazy_translate("auth.username.max_length"),
        },
    )
    email = serializers.EmailField(
        max_length=254,
        trim_whitespace=True,
        error_messages={
            "required": lazy_translate("auth.email.required"),
            "blank": lazy_translate("auth.email.blank"),
            "invalid": lazy_translate("auth.email.invalid"),
            "max_length": lazy_translate("auth.email.max_length"),
        },
    )
    first_name = serializers.CharField(
        max_length=150,
        required=False,
        allow_blank=True,
        error_messages={"max_length": lazy_translate("auth.first_name.max_length")},
    )
    password = serializers.CharField(
        write_only=True,
        trim_whitespace=False,
        allow_blank=False,
        error_messages={
            "required": lazy_translate("auth.password.required"),
            "blank": lazy_translate("auth.password.blank"),
        },
    )
    password_confirm = serializers.CharField(
        write_only=True,
        trim_whitespace=False,
        allow_blank=False,
        error_messages={
            "required": lazy_translate("auth.password_confirm.required"),
            "blank": lazy_translate("auth.password_confirm.blank"),
        },
    )
    loves_bees = serializers.BooleanField(
        required=False,
        default=False,
        error_messages={"invalid": lazy_translate("auth.loves_bees.invalid")},
    )

    def validate_username(self, value):
        if not value.replace("_", "").replace(".", "").isalnum():
            raise serializers.ValidationError(
                translate("auth.username.invalid_format")
            )
        if User.objects.filter(username__iexact=value).exists():
            raise serializers.ValidationError(translate("auth.username.taken"))
        return value

    def validate_email(self, value):
        value = value.strip().lower()
        if User.objects.filter(email__iexact=value).exists():
            raise serializers.ValidationError(translate("auth.email.taken"))
        return value

    def validate(self, attrs):
        if attrs["password"] != attrs["password_confirm"]:
            raise serializers.ValidationError({
                "password_confirm": translate("auth.password_confirm.mismatch")
            })

        if not attrs.get("loves_bees", False):
            raise serializers.ValidationError({
                "loves_bees": translate("auth.loves_bees.required")
            })

        candidate = User(
            username=attrs["username"],
            email=attrs["email"],
            first_name=attrs.get("first_name", ""),
        )
        try:
            validate_password(attrs["password"], user=candidate)
        except DjangoValidationError as exc:
            errors = [localize_password_validation_message(message) for message in exc.messages]
            raise serializers.ValidationError({"password": errors}) from exc

        return attrs

    def create(self, validated_data):
        validated_data.pop("password_confirm")
        validated_data.pop("loves_bees", None)
        password = validated_data.pop("password")
        return User.objects.create_user(
            **validated_data,
            password=password,
            role=User.Role.USER,
            loves_bees=True,
        )


class LoginSerializer(JsonLocalizedSerializer):
    """Authenticate using either a username or an email address."""

    identifier = serializers.CharField(trim_whitespace=True)
    password = serializers.CharField(
        write_only=True,
        trim_whitespace=False,
        allow_blank=False,
    )

    def validate(self, attrs):
        request = self.context.get("request")
        identifier = attrs["identifier"].strip()
        username = identifier

        if "@" in identifier:
            matching_user = User.objects.filter(email__iexact=identifier).only("username").first()
            username = matching_user.username if matching_user else identifier

        user = authenticate(
            request=request._request if request is not None else None,
            username=username,
            password=attrs["password"],
        )
        if user is None:
            raise AuthenticationFailed(translate("auth.invalid_credentials"))
        if not user.is_active:
            raise PermissionDenied(translate("auth.account_deactivated"))
        if not user.loves_bees:
            raise PermissionDenied(translate("auth.loves_bees_required"))

        attrs["user"] = user
        return attrs


class ProfileSerializer(JsonLocalizedModelSerializer):
    """Validate the editable fields on the current user's profile."""

    email = serializers.EmailField(
        required=False,
        max_length=254,
        trim_whitespace=True,
        error_messages={
            "blank": lazy_translate("auth.email.invalid"),
            "invalid": lazy_translate("auth.email.invalid"),
            "max_length": lazy_translate("auth.email.max_length"),
        },
    )
    first_name = serializers.CharField(
        required=False,
        max_length=150,
        allow_blank=True,
        error_messages={"max_length": lazy_translate("auth.first_name.max_length")},
    )
    avatar_background = serializers.ChoiceField(
        choices=User._meta.get_field("avatar_background").choices,
        required=False,
        error_messages={"invalid_choice": lazy_translate("profile.avatar_background_invalid")},
    )
    avatar_letter = serializers.CharField(
        required=False,
        min_length=1,
        max_length=1,
        trim_whitespace=True,
        error_messages={
            "blank": lazy_translate("profile.avatar_letter_invalid"),
            "min_length": lazy_translate("profile.avatar_letter_invalid"),
            "max_length": lazy_translate("profile.avatar_letter_invalid"),
        },
    )

    class Meta:
        model = User
        fields = ("email", "first_name", "avatar_background", "avatar_letter")

    def validate_email(self, value):
        value = value.strip().lower()
        users = User.objects.filter(email__iexact=value).exclude(pk=self.instance.pk)
        if users.exists():
            raise serializers.ValidationError(
                translate("auth.email.used_by_another")
            )
        return value

    def validate_avatar_letter(self, value):
        value = value.upper()
        if not value.isalnum():
            raise serializers.ValidationError(
                translate("profile.avatar_letter_invalid")
            )
        return value
