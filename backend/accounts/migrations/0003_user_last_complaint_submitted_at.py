from django.db import migrations, models
from django.utils.translation import gettext_lazy as _


class Migration(migrations.Migration):
    dependencies = [
        ("accounts", "0002_user_avatar_background_user_avatar_letter_and_more"),
    ]

    operations = [
        migrations.AddField(
            model_name="user",
            name="last_complaint_submitted_at",
            field=models.DateTimeField(
                blank=True,
                editable=False,
                null=True,
                verbose_name=_("Час останнього звернення"),
            ),
        ),
    ]
