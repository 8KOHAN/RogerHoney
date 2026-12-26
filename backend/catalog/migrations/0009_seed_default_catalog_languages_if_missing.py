from django.db import migrations


def seed_default_catalog_languages_if_missing(apps, schema_editor):
    """Ensure supported base languages exist on databases that already ran older migrations."""
    CatalogLanguage = apps.get_model("catalog", "CatalogLanguage")
    database = schema_editor.connection.alias
    languages = CatalogLanguage.objects.using(database)

    languages.get_or_create(
        code="uk",
        defaults={
            "name": "Ukrainian",
            "native_name": "Українська",
            "is_active": True,
            "sort_order": 0,
        },
    )
    languages.get_or_create(
        code="en",
        defaults={
            "name": "English",
            "native_name": "English",
            "is_active": True,
            "sort_order": 1,
        },
    )


def keep_default_catalog_languages(apps, schema_editor):
    # Do not delete language rows during rollback; translations may reference them.
    pass


class Migration(migrations.Migration):
    dependencies = [("catalog", "0008_productcomment_parent")]

    operations = [
        migrations.RunPython(
            seed_default_catalog_languages_if_missing,
            keep_default_catalog_languages,
        ),
    ]
