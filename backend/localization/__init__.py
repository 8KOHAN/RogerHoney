"""JSON-based request localization for the ROGER HONEY API."""

from .catalog import DEFAULT_LANGUAGE, SUPPORTED_LANGUAGES, lazy_translate, translate

__all__ = (
    "DEFAULT_LANGUAGE",
    "SUPPORTED_LANGUAGES",
    "lazy_translate",
    "translate",
)
