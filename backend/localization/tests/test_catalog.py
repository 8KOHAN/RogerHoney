"""JsonCatalogTests tests."""

import json
from pathlib import Path
from string import Formatter
from django.test import TestCase
from localization.catalog import resolve_language, translate

class JsonCatalogTests(TestCase):
    def test_both_catalogs_are_valid_and_have_the_same_keys(self):
        locale_directory = Path(__file__).resolve().parent.parent / "locales"
        english = json.loads((locale_directory / "en.json").read_text(encoding="utf-8"))
        ukrainian = json.loads((locale_directory / "uk.json").read_text(encoding="utf-8"))

        def flatten(value, prefix=""):
            messages = {}
            for key, item in value.items():
                full_key = f"{prefix}.{key}" if prefix else key
                if isinstance(item, dict):
                    messages.update(flatten(item, full_key))
                else:
                    messages[full_key] = item
            return messages

        english_messages = flatten(english)
        ukrainian_messages = flatten(ukrainian)
        self.assertEqual(set(english_messages), set(ukrainian_messages))

        formatter = Formatter()
        for key, english_message in english_messages.items():
            with self.subTest(key=key):
                english_placeholders = {
                    field_name
                    for _, field_name, _, _ in formatter.parse(english_message)
                    if field_name is not None
                }
                ukrainian_placeholders = {
                    field_name
                    for _, field_name, _, _ in formatter.parse(ukrainian_messages[key])
                    if field_name is not None
                }
                self.assertEqual(english_placeholders, ukrainian_placeholders)

    def test_language_negotiation_supports_region_tags_and_quality_values(self):
        self.assertEqual(resolve_language("uk-UA,uk;q=0.9,en;q=0.8"), "uk")
        self.assertEqual(resolve_language("fr-FR, en-US;q=0.8"), "en")
        self.assertEqual(resolve_language("fr-FR,uk;q=0.9"), "uk")
        self.assertEqual(resolve_language("*"), "en")

    def test_translation_uses_english_fallback_and_interpolates_parameters(self):
        self.assertEqual(translate("catalog.gallery_limit", language="fr"), "A product can have no more than 10 images.")
        self.assertEqual(translate("validation.min_length", language="uk", min_length=3), "У цьому полі має бути щонайменше 3 символів.")
