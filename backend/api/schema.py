"""OpenAPI schema customizations shared by the API documentation."""

from copy import deepcopy


HTTP_METHODS = {"get", "post", "put", "patch", "delete", "options", "head", "trace"}


def add_language_header_parameter(result, generator, request, public):
    """Expose the supported response-language header on each API operation."""
    language_parameter = {
        "name": "X-Language",
        "in": "header",
        "required": False,
        "description": "Language for localized API responses.",
        "schema": {
            "type": "string",
            "enum": ["en", "uk"],
            "default": "en",
        },
    }

    for path_item in result.get("paths", {}).values():
        if not isinstance(path_item, dict):
            continue

        for method, operation in path_item.items():
            if method not in HTTP_METHODS or not isinstance(operation, dict):
                continue

            parameters = operation.setdefault("parameters", [])
            if not any(
                parameter.get("name") == "X-Language"
                and parameter.get("in") == "header"
                for parameter in parameters
            ):
                parameters.append(deepcopy(language_parameter))

    return result
