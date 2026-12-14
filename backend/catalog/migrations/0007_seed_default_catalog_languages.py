from django.db import migrations


def seed_default_catalog_languages(apps, schema_editor):
    CatalogLanguage = apps.get_model("catalog", "CatalogLanguage")
    database = schema_editor.connection.alias
    languages = CatalogLanguage.objects.using(database)

    ukrainian, _created = languages.get_or_create(
        code="uk",
        defaults={
            "name": "Ukrainian",
            "native_name": "Українська",
            "is_active": True,
            "sort_order": 0,
        },
    )
    if not ukrainian.is_active:
        ukrainian.is_active = True
        ukrainian.save(using=database, update_fields=("is_active",))

    english, _created = languages.get_or_create(
        code="en",
        defaults={
            "name": "English",
            "native_name": "English",
            "is_active": True,
            "sort_order": 1,
        },
    )
    if not english.is_active:
        english.is_active = True
        english.save(using=database, update_fields=("is_active",))


def keep_catalog_languages(apps, schema_editor):
    # Keep language records on rollback; translations may already refer to them.
    pass


class Migration(migrations.Migration):
    dependencies = [("catalog", "0006_alter_cataloglanguage_options_alter_category_options_and_more")]

    operations = [
        migrations.RunPython(seed_default_catalog_languages, keep_catalog_languages),
    ]
