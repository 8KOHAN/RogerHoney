"""Translate standard Django password-validator messages without gettext catalogs."""

import re

from .catalog import translate

_TOO_SHORT = re.compile(
    r"^This password is too short\. It must contain at least (?P<min_length>\d+) characters\.$"
)


def localize_password_validation_message(message: str) -> str:
    """Map Django's default English password-validator messages to JSON keys."""
    match = _TOO_SHORT.match(str(message))
    if match:
        return translate("password_validation.too_short", min_length=match.group("min_length"))

    normalized = str(message).strip()
    if normalized == "This password is too common.":
        return translate("password_validation.too_common")
    if normalized == "This password is entirely numeric.":
        return translate("password_validation.entirely_numeric")
    if normalized.startswith("The password is too similar to the ") and normalized.endswith("."):
        return translate("password_validation.too_similar")

    # Preserve custom password-validator messages that this project does not own.
    return str(message)
