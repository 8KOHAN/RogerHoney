"""Serializers for authentication and account profile endpoints."""

from django.contrib.auth import authenticate
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError as DjangoValidationError
from rest_framework import serializers
from rest_framework.exceptions import AuthenticationFailed, PermissionDenied

from .models import User


class UserSerializer(serializers.ModelSerializer):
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


class RegisterSerializer(serializers.Serializer):
    """Validate registration data and create a regular user account."""

    username = serializers.CharField(
        min_length=3,
        max_length=150,
        trim_whitespace=True,
        error_messages={
            "required": "Вкажіть ім'я користувача.",
            "blank": "Вкажіть ім'я користувача.",
            "min_length": "Ім'я користувача має містити щонайменше 3 символи.",
            "max_length": "Ім'я користувача не може бути довшим за 150 символів.",
        },
    )
    email = serializers.EmailField(
        max_length=254,
        trim_whitespace=True,
        error_messages={
            "required": "Вкажіть електронну пошту.",
            "blank": "Вкажіть електронну пошту.",
            "invalid": "Вкажіть коректну електронну пошту.",
            "max_length": "Електронна пошта не може бути довшою за 254 символи.",
        },
    )
    first_name = serializers.CharField(
        max_length=150,
        required=False,
        allow_blank=True,
        error_messages={"max_length": "Ім'я не може бути довшим за 150 символів."},
    )
    password = serializers.CharField(
        write_only=True,
        trim_whitespace=False,
        allow_blank=False,
        error_messages={"required": "Вкажіть пароль.", "blank": "Вкажіть пароль."},
    )
    password_confirm = serializers.CharField(
        write_only=True,
        trim_whitespace=False,
        allow_blank=False,
        error_messages={"required": "Підтвердіть пароль.", "blank": "Підтвердіть пароль."},
    )
    loves_bees = serializers.BooleanField(
        required=False,
        default=False,
        error_messages={"invalid": "Підтвердіть, що ви любите бджіл."},
    )

    def validate_username(self, value):
        if not value.replace("_", "").replace(".", "").isalnum():
            raise serializers.ValidationError(
                "Використовуйте літери, цифри, крапку або підкреслення."
            )
        if User.objects.filter(username__iexact=value).exists():
            raise serializers.ValidationError("Це ім'я користувача вже зайняте.")
        return value

    def validate_email(self, value):
        value = value.strip().lower()
        if User.objects.filter(email__iexact=value).exists():
            raise serializers.ValidationError("Ця електронна пошта вже використовується.")
        return value

    def validate(self, attrs):
        if attrs["password"] != attrs["password_confirm"]:
            raise serializers.ValidationError({"password_confirm": "Паролі не збігаються."})

        if not attrs.get("loves_bees", False):
            raise serializers.ValidationError({
                "loves_bees": "Підтвердіть, що ви любите бджіл, щоб створити обліковий запис."
            })

        candidate = User(
            username=attrs["username"],
            email=attrs["email"],
            first_name=attrs.get("first_name", ""),
        )
        try:
            validate_password(attrs["password"], user=candidate)
        except DjangoValidationError as exc:
            raise serializers.ValidationError({"password": list(exc.messages)}) from exc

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


class LoginSerializer(serializers.Serializer):
    """Authenticate using either a username or an email address."""

    identifier = serializers.CharField(trim_whitespace=True)
    password = serializers.CharField(write_only=True, trim_whitespace=False, allow_blank=False)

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
            raise AuthenticationFailed("Неправильні дані для входу.")
        if not user.is_active:
            raise PermissionDenied("Цей обліковий запис деактивовано.")
        if not user.loves_bees:
            raise PermissionDenied("Для входу потрібно підтвердити любов до бджіл.")

        attrs["user"] = user
        return attrs


class ProfileSerializer(serializers.ModelSerializer):
    """Validate the editable fields on the current user's profile."""

    email = serializers.EmailField(
        required=False,
        max_length=254,
        trim_whitespace=True,
        error_messages={
            "blank": "Вкажіть коректну електронну пошту.",
            "invalid": "Вкажіть коректну електронну пошту.",
            "max_length": "Електронна пошта не може бути довшою за 254 символи.",
        },
    )
    first_name = serializers.CharField(
        required=False,
        max_length=150,
        allow_blank=True,
        error_messages={"max_length": "Ім'я не може бути довшим за 150 символів."},
    )
    avatar_background = serializers.ChoiceField(
        choices=User._meta.get_field("avatar_background").choices,
        required=False,
        error_messages={"invalid_choice": "Оберіть один із доступних кольорів аватара."},
    )
    avatar_letter = serializers.CharField(
        required=False,
        min_length=1,
        max_length=1,
        trim_whitespace=True,
        error_messages={
            "blank": "Вкажіть одну літеру або цифру для аватара.",
            "min_length": "Вкажіть одну літеру або цифру для аватара.",
            "max_length": "Вкажіть одну літеру або цифру для аватара.",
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
                "Ця електронна пошта вже використовується іншим користувачем."
            )
        return value

    def validate_avatar_letter(self, value):
        value = value.upper()
        if not value.isalnum():
            raise serializers.ValidationError("Вкажіть одну літеру або цифру для аватара.")
        return value
