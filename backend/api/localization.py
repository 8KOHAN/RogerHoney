"""Locale negotiation and catalog-content fallback helpers."""
from __future__ import annotations

from collections.abc import Iterable

from catalog.models import CatalogLanguage


def _active_language_codes(request=None) -> set[str]:
    if request is not None and hasattr(request, "_catalog_active_language_codes"):
        return request._catalog_active_language_codes
    codes = set(CatalogLanguage.objects.filter(is_active=True).values_list("code", flat=True))
    if request is not None:
        request._catalog_active_language_codes = codes
    return codes


def _default_language_code(request=None) -> str:
    if request is not None and hasattr(request, "_catalog_default_language_code"):
        return request._catalog_default_language_code
    code = CatalogLanguage.objects.filter(is_default=True, is_active=True).values_list("code", flat=True).first() or "uk"
    if request is not None:
        request._catalog_default_language_code = code
    return code


def get_request_language_code(request) -> str:
    """Resolve the best active catalog language from the Accept-Language header."""
    if request is None:
        return "uk"

    header = request.headers.get("Accept-Language", "")
    weighted_candidates: list[tuple[float, int, str]] = []
    sequence = 0
    for part in header.split(","):
        tokens = part.split(";")
        code = tokens[0].strip().replace("_", "-").lower()
        if not code or code == "*":
            continue
        quality = 1.0
        for token in tokens[1:]:
            token = token.strip()
            if token.startswith("q="):
                try:
                    quality = float(token[2:])
                except ValueError:
                    quality = 0.0
        if quality <= 0:
            continue
        weighted_candidates.append((quality, sequence, code))
        sequence += 1
        base_code = code.split("-", 1)[0]
        if base_code != code:
            weighted_candidates.append((quality, sequence, base_code))
            sequence += 1

    available = _active_language_codes(request)
    for _quality, _sequence, candidate in sorted(weighted_candidates, key=lambda item: (-item[0], item[1])):
        if candidate in available:
            return candidate
    return _default_language_code(request)


def translation_rows(instance) -> Iterable:
    """Use prefetched translation rows when available to prevent N+1 queries."""
    cached = getattr(instance, "_prefetched_objects_cache", {}).get("translations")
    if cached is not None:
        return cached
    return instance.translations.select_related("language").all()


def get_catalog_translation(instance, language_code: str):
    for translation in translation_rows(instance):
        if translation.language.code == language_code:
            return translation
    return None


def localized_catalog_value(instance, field_name: str, request=None) -> str:
    """Return requested translation, then default translation, then legacy field."""
    requested_code = get_request_language_code(request)
    requested = get_catalog_translation(instance, requested_code)
    value = getattr(requested, field_name, "") if requested else ""
    if isinstance(value, str) and value.strip():
        return value

    default_code = _default_language_code(request)
    if default_code != requested_code:
        fallback = get_catalog_translation(instance, default_code)
        value = getattr(fallback, field_name, "") if fallback else ""
        if isinstance(value, str) and value.strip():
            return value

    return getattr(instance, field_name, "")
