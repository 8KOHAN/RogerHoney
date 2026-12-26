from django.db import migrations, models
import django.db.models.deletion


class Migration(migrations.Migration):

    dependencies = [
        ("catalog", "0007_seed_default_catalog_languages"),
    ]

    operations = [
        migrations.AddField(
            model_name="productcomment",
            name="parent",
            field=models.ForeignKey(
                blank=True,
                null=True,
                on_delete=django.db.models.deletion.SET_NULL,
                related_name="replies",
                to="catalog.productcomment",
                verbose_name="Відповідь на коментар",
            ),
        ),
    ]
