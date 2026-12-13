"""Localize common DRF exception responses while preserving their error codes."""

import re

from rest_framework.exceptions import ErrorDetail
from rest_framework.views import exception_handler as drf_exception_handler

from .catalog import translate


_EXACT_MESSAGES = {
    "Authentication credentials were not provided.": "api.authentication_required",
    "You do not have permission to perform this action.": "api.permission_denied",
    "Not found.": "api.not_found",
    "Could not satisfy the request Accept header.": "api.not_acceptable",
    "Unsupported media type.": "api.unsupported_media_type",
    "Throttled.": "api.throttled",
    "Request was throttled.": "api.throttled",
    "Incorrect authentication credentials.": "api.authentication_failed",
    "Malformed request.": "api.malformed_request",
    "Invalid page.": "api.invalid_page",
}
_METHOD_NOT_ALLOWED = re.compile(r'^Method "(?P<method>[A-Z]+)" not allowed\.$')
_UNSUPPORTED_MEDIA_TYPE = re.compile(r'^Unsupported media type "(?P<media_type>.+)" in request\.$')


def _localize_value(value):
    if isinstance(value, ErrorDetail):
        original = str(value)
        key = _EXACT_MESSAGES.get(original)
        parameters = {}

        if key is None:
            match = _METHOD_NOT_ALLOWED.match(original)
            if match:
                key = "api.method_not_allowed"
                parameters = match.groupdict()

        if key is None:
            match = _UNSUPPORTED_MEDIA_TYPE.match(original)
            if match:
                key = "api.unsupported_media_type_with_value"
                parameters = match.groupdict()

        if key is None:
            return value
        return ErrorDetail(translate(key, **parameters), code=value.code)

    if isinstance(value, dict):
        return {key: _localize_value(item) for key, item in value.items()}
    if isinstance(value, list):
        return [_localize_value(item) for item in value]
    if isinstance(value, tuple):
        return tuple(_localize_value(item) for item in value)
    return value


def json_translation_exception_handler(exc, context):
    """Use DRF's status/code behavior, translating its human-readable messages."""
    response = drf_exception_handler(exc, context)
    if response is not None and response.data is not None:
        response.data = _localize_value(response.data)
    return response
