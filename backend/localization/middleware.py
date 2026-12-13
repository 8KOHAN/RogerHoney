"""Resolve a JSON locale for each request without gettext catalog files."""

from django.utils.cache import patch_vary_headers

from .catalog import activate_language, deactivate_language, resolve_language


class JsonLocaleMiddleware:
    """Select the API language from X-Language or the browser's Accept-Language.

    X-Language is intended for an explicit choice made in the application UI.
    Accept-Language is the browser/system preference and is used as the fallback.
    """

    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        explicit_language = request.headers.get("X-Language", "").strip()
        if explicit_language:
            language = resolve_language(explicit_language)
        else:
            language = resolve_language(request.headers.get("Accept-Language", ""))

        request.language = language
        request.LANGUAGE_CODE = language
        token = activate_language(language)
        try:
            response = self.get_response(request)
        finally:
            deactivate_language(token)

        response["Content-Language"] = language
        patch_vary_headers(response, ("Accept-Language", "X-Language"))
        return response
