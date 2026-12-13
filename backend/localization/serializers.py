"""Serializer bases that localize DRF's built-in validation messages from JSON."""

from django.core.validators import MaxLengthValidator, MaxValueValidator, MinLengthValidator, MinValueValidator
from django.utils.functional import lazy
from rest_framework import serializers

from .catalog import lazy_translate


DEFAULT_ERROR_KEYS = {
    "required": "validation.required",
    "null": "validation.null",
    "blank": "validation.blank",
    "invalid_choice": "validation.invalid_choice",
    "unique": "validation.unique",
    "max_length": "validation.max_length",
    "min_length": "validation.min_length",
    "max_value": "validation.max_value",
    "min_value": "validation.min_value",
    "max_digits": "validation.max_digits",
    "max_decimal_places": "validation.max_decimal_places",
    "max_whole_digits": "validation.max_whole_digits",
    "invalid_integer": "validation.invalid_integer",
    "invalid_number": "validation.invalid_number",
    "invalid_float": "validation.invalid_number",
    "invalid_pk_value": "validation.invalid_pk_value",
    "does_not_exist": "validation.does_not_exist",
    "incorrect_type": "validation.incorrect_type",
    "empty": "validation.empty",
    "not_a_list": "validation.not_a_list",
    "not_a_dict": "validation.not_a_dict",
    "invalid_email": "validation.invalid_email",
    "invalid_image": "validation.invalid_image",
    "invalid_url": "validation.invalid_url",
    "not_a_valid_uuid": "validation.invalid_uuid",
}


DEFAULT_INVALID_MESSAGE_KEYS = {
    "Not a valid string.": "validation.invalid_string",
    "Must be a valid boolean.": "validation.invalid_boolean",
    "A valid integer is required.": "validation.invalid_integer",
    "A valid number is required.": "validation.invalid_number",
    "Enter a valid email address.": "validation.invalid_email",
    "Enter a valid URL.": "validation.invalid_url",
    "Enter a valid UUID.": "validation.invalid_uuid",
    "Upload a valid image.": "validation.invalid_image",
    "Enter a valid date.": "validation.invalid_date",
    "Date has wrong format. Use one of these formats instead: {format}.": "validation.invalid_date_format",
    "Enter a valid time.": "validation.invalid_time",
    "Time has wrong format. Use one of these formats instead: {format}.": "validation.invalid_time_format",
    "Enter a valid date/time.": "validation.invalid_datetime",
    "Datetime has wrong format. Use one of these formats instead: {format}.": "validation.invalid_datetime_format",
    "Enter a valid IPv4 or IPv6 address.": "validation.invalid_ip_address",
    "Value must be valid JSON.": "validation.invalid_json",
}

def _lazy_format(message, **parameters):
    """Format a lazy message only when a validator raises it in a request."""
    def format_message():
        return str(message).format(**parameters)

    return lazy(format_message, str)()


class JsonLocalizedErrorsMixin:
    """Replace only DRF's untouched defaults, preserving custom field messages."""

    def get_fields(self):
        fields = super().get_fields()
        for field in fields.values():
            self._localize_field_defaults(field)
        return fields

    @classmethod
    def _localize_field_defaults(cls, field):
        current_messages = getattr(field, "error_messages", {})
        default_messages = getattr(field, "default_error_messages", {})

        for code, translation_key in DEFAULT_ERROR_KEYS.items():
            current_message = current_messages.get(code)
            default_message = default_messages.get(code)
            if current_message is not None and current_message is default_message:
                current_messages[code] = lazy_translate(translation_key)

        # The same DRF error code (usually `invalid`) has different defaults
        # for strings, booleans, dates, JSON and other field types. Preserve that
        # specificity instead of replacing all of them with one generic message.
        current_invalid = current_messages.get("invalid")
        default_invalid = default_messages.get("invalid")
        if current_invalid is not None and current_invalid is default_invalid:
            translation_key = DEFAULT_INVALID_MESSAGE_KEYS.get(str(default_invalid))
            if translation_key:
                current_messages["invalid"] = lazy_translate(translation_key)

        # DRF wraps child fields in ListField/DictField/ManyRelatedField. Localize
        # these recursively as well, without touching the values of user data.
        child = getattr(field, "child", None)
        if child is not None:
            cls._localize_field_defaults(child)

        validator_specs = (
            (MaxLengthValidator, "max_length", "max_length"),
            (MinLengthValidator, "min_length", "min_length"),
            (MaxValueValidator, "max_value", "max_value"),
            (MinValueValidator, "min_value", "min_value"),
        )
        for validator in getattr(field, "validators", ()):
            for validator_type, code, parameter_name in validator_specs:
                if not isinstance(validator, validator_type) or code not in current_messages:
                    continue
                limit_value = getattr(validator, "limit_value", None)
                if callable(limit_value):
                    continue
                validator.message = _lazy_format(
                    current_messages[code],
                    **{parameter_name: limit_value},
                )

        child_relation = getattr(field, "child_relation", None)
        if child_relation is not None:
            cls._localize_field_defaults(child_relation)


class JsonLocalizedSerializer(JsonLocalizedErrorsMixin, serializers.Serializer):
    """Serializer with JSON-backed default validation errors."""


class JsonLocalizedModelSerializer(JsonLocalizedErrorsMixin, serializers.ModelSerializer):
    """ModelSerializer with JSON-backed default validation errors."""
