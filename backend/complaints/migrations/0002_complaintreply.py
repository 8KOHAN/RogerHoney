# Generated for the customer-support reply thread.

from django.conf import settings
from django.db import migrations, models
import django.db.models.deletion


class Migration(migrations.Migration):
    dependencies = [
        ("complaints", "0001_initial"),
        migrations.swappable_dependency(settings.AUTH_USER_MODEL),
    ]

    operations = [
        migrations.CreateModel(
            name="ComplaintReply",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
                ("message", models.TextField(verbose_name="Текст відповіді")),
                (
                    "email_status",
                    models.CharField(
                        choices=[
                            ("pending", "Очікує надсилання"),
                            ("sent", "Надіслано"),
                            ("failed", "Помилка надсилання"),
                        ],
                        db_index=True,
                        default="pending",
                        max_length=12,
                        verbose_name="Статус електронної пошти",
                    ),
                ),
                ("email_error", models.CharField(blank=True, max_length=500, verbose_name="Помилка електронної пошти")),
                ("created_at", models.DateTimeField(auto_now_add=True, verbose_name="Створено")),
                (
                    "author",
                    models.ForeignKey(
                        on_delete=django.db.models.deletion.PROTECT,
                        related_name="complaint_replies",
                        to=settings.AUTH_USER_MODEL,
                        verbose_name="Автор відповіді",
                    ),
                ),
                (
                    "complaint",
                    models.ForeignKey(
                        on_delete=django.db.models.deletion.CASCADE,
                        related_name="replies",
                        to="complaints.complaint",
                        verbose_name="Звернення",
                    ),
                ),
            ],
            options={
                "verbose_name": "Відповідь на звернення",
                "verbose_name_plural": "Відповіді на звернення",
                "ordering": ("created_at", "id"),
                "constraints": [
                    models.CheckConstraint(
                        condition=~models.Q(("message", "")),
                        name="complaint_reply_message_not_empty",
                    ),
                ],
            },
        ),
    ]
