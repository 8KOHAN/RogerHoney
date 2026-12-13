"""Language negotiation and query helpers for translated catalog content."""

from django.conf import settings
from django.db.models import OuterRef, Subquery, Value
from django.db.models.functions import Coalesce

from .models import CatalogLanguage, normalize_language_code


def _accepted_language_ranges(header_value):
    """Parse Accept-Language into valid tags ordered by quality and source order."""
    accepted = []
    for position, item in enumerate((header_value or "").split(",")):
        language_range, *parameters = item.strip().split(";")
        language_range = normalize_language_code(language_range)
        if not language_range or language_range == "*":
            continue

        quality = 1.0
        for parameter in parameters:
            key, separator, raw_value = parameter.strip().partition("=")
            if separator and key.strip().lower() == "q":
                try:
                    quality = float(raw_value.strip())
                except ValueError:
                    quality = 0.0
                break

        if 0 < quality <= 1:
            accepted.append((-quality, position, language_range))

    return [language for _, _, language in sorted(accepted)]


def _match_supported_language(language_range, available_codes):
    """Match a language tag to an active exact tag or a supported parent tag."""
    candidate = normalize_language_code(language_range)
    while candidate:
        if candidate in available_codes:
            return candidate
        if "-" not in candidate:
            return None
        candidate = candidate.rsplit("-", 1)[0]
    return None


def get_requested_catalog_language_code(request=None):
    """Resolve an active catalog language from Accept-Language.

    This negotiation is intentionally independent from Django's ``LANGUAGES``
    setting: catalog languages are managed as database records, while Django's
    locale catalog controls the language of API error and validation messages.
    """
    if request is not None:
        cached = getattr(request, "_catalog_language_code", None)
        if cached:
            return cached

    header_value = ""
    if request is not None:
        headers = getattr(request, "headers", None)
        if headers is not None:
            header_value = headers.get("Accept-Language", "")
        else:
            header_value = getattr(request, "META", {}).get("HTTP_ACCEPT_LANGUAGE", "")

    active_codes = list(
        CatalogLanguage.objects.filter(is_active=True)
        .order_by("sort_order", "code")
        .values_list("code", flat=True)
    )
    available_codes = set(active_codes)
    catalog_default_code = normalize_language_code(
        getattr(settings, "CATALOG_DEFAULT_LANGUAGE", "uk")
    )
    application_default_code = normalize_language_code(
        getattr(settings, "LANGUAGE_CODE", "en")
    )

    # The selected display language follows the application locale by default.
    # A missing field translation still falls back to the catalog's source language.
    fallback_code = application_default_code
    if fallback_code not in available_codes:
        fallback_code = catalog_default_code
    if fallback_code not in available_codes and active_codes:
        fallback_code = active_codes[0]
    selected_code = fallback_code
    for accepted_code in _accepted_language_ranges(header_value):
        matched_code = _match_supported_language(accepted_code, available_codes)
        if matched_code is not None:
            selected_code = matched_code
            break

    if request is not None:
        request._catalog_language_code = selected_code
    return selected_code


def order_by_localized_name(queryset, translation_model, owner_field, language_code):
    """Sort catalog entities by requested-language name with default-language fallback."""
    default_code = normalize_language_code(
        getattr(settings, "CATALOG_DEFAULT_LANGUAGE", "uk")
    )
    selected_name = Subquery(
        translation_model.objects.filter(
            **{f"{owner_field}_id": OuterRef("pk"), "language__code": language_code}
        ).order_by().values("name")[:1]
    )
    default_name = Subquery(
        translation_model.objects.filter(
            **{f"{owner_field}_id": OuterRef("pk"), "language__code": default_code}
        ).order_by().values("name")[:1]
    )
    return queryset.annotate(
        _localized_name=Coalesce(selected_name, default_name, Value(""))
    ).order_by("_localized_name", "pk")
