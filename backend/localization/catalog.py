"""Load JSON translation catalogs and expose a small, framework-neutral API."""

from __future__ import annotations

import json
from contextvars import ContextVar, Token
from functools import lru_cache
from pathlib import Path
from typing import Any

from django.utils.functional import lazy

DEFAULT_LANGUAGE = "en"
SUPPORTED_LANGUAGES = ("en", "uk")
_LOCALES_DIR = Path(__file__).resolve().parent / "locales"
_current_language: ContextVar[str] = ContextVar("roger_honey_language", default=DEFAULT_LANGUAGE)


@lru_cache(maxsize=len(SUPPORTED_LANGUAGES))
def _load_catalog(language: str) -> dict[str, Any]:
    """Load one JSON catalog once per process."""
    path = _LOCALES_DIR / f"{language}.json"
    try:
        with path.open("r", encoding="utf-8") as catalog_file:
            catalog = json.load(catalog_file)
    except (OSError, json.JSONDecodeError) as exc:
        raise RuntimeError(f"Unable to load localization catalog: {path}") from exc

    if not isinstance(catalog, dict):
        raise RuntimeError(f"Localization catalog must contain a JSON object: {path}")
    return catalog


def _lookup(catalog: dict[str, Any], key: str) -> str | None:
    value: Any = catalog
    for part in key.split("."):
        if not isinstance(value, dict) or part not in value:
            return None
        value = value[part]
    return value if isinstance(value, str) else None


def _language_candidates(value: str) -> list[tuple[float, int, str]]:
    """Parse an Accept-Language-like value, honoring quality and order."""
    candidates: list[tuple[float, int, str]] = []
    for index, item in enumerate((value or "").split(",")):
        parts = item.strip().split(";")
        language = parts[0].strip().replace("_", "-").lower()
        if not language or language == "*":
            continue

        quality = 1.0
        for parameter in parts[1:]:
            name, separator, raw_value = parameter.strip().partition("=")
            if separator and name.strip().lower() == "q":
                try:
                    quality = float(raw_value.strip())
                except ValueError:
                    quality = 0.0
                break

        if quality > 0:
            candidates.append((min(quality, 1.0), index, language))

    return sorted(candidates, key=lambda candidate: (-candidate[0], candidate[1]))


def resolve_language(value: str | None) -> str:
    """Resolve a language tag or Accept-Language header to a supported locale."""
    for _quality, _index, tag in _language_candidates(value or ""):
        if tag in SUPPORTED_LANGUAGES:
            return tag

        base_language = tag.split("-", maxsplit=1)[0]
        if base_language in SUPPORTED_LANGUAGES:
            return base_language

    return DEFAULT_LANGUAGE


def activate_language(language: str) -> Token:
    """Activate a locale for the current request context."""
    resolved = resolve_language(language)
    return _current_language.set(resolved)


def deactivate_language(token: Token) -> None:
    """Restore the locale that was active before the current request."""
    _current_language.reset(token)


def get_current_language() -> str:
    return _current_language.get()


def translate(key: str, *, language: str | None = None, **parameters: object) -> str:
    """Translate a dotted key with an English fallback and safe interpolation."""
    requested_language = resolve_language(language) if language else get_current_language()
    message = _lookup(_load_catalog(requested_language), key)

    if message is None and requested_language != DEFAULT_LANGUAGE:
        message = _lookup(_load_catalog(DEFAULT_LANGUAGE), key)

    if message is None:
        # Keep untranslated keys visible during development instead of silently
        # producing an empty error message.
        return key

    if parameters:
        try:
            message = message.format(**parameters)
        except (KeyError, ValueError):
            # A malformed or incomplete placeholder should not crash a request.
            return message
    return message


lazy_translate = lazy(translate, str)
