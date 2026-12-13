from django.db import models
from django.db.models import Q
from django.utils.translation import gettext_lazy as _


class Complaint(models.Model):
    class Topic(models.TextChoices):
        PRODUCT_QUALITY = "product_quality", _("Якість продукції")
        ORDER_PAYMENT = "order_payment", _("Замовлення та оплата")
        DELIVERY = "delivery", _("Доставка")
        SERVICE = "service", _("Обслуговування")
        WEBSITE = "website", _("Робота сайту")
        OTHER = "other", _("Інше")

    class Status(models.TextChoices):
        NEW = "new", _("Нова")
        IN_PROGRESS = "in_progress", _("В опрацюванні")
        RESOLVED = "resolved", _("Вирішена")

    full_name = models.CharField(max_length=120, verbose_name=_("Ім'я"))
    email = models.EmailField(verbose_name=_("Електронна пошта"))
    phone = models.CharField(max_length=32, blank=True, verbose_name=_("Телефон"))
    topic = models.CharField(max_length=24, choices=Topic.choices, default=Topic.OTHER, verbose_name=_("Тема"))
    order_number = models.CharField(max_length=64, blank=True, verbose_name=_("Номер замовлення"))
    message = models.TextField(verbose_name=_("Опис звернення"))
    status = models.CharField(max_length=16, choices=Status.choices, default=Status.NEW, db_index=True, verbose_name=_("Статус"))
    created_at = models.DateTimeField(auto_now_add=True, verbose_name=_("Створено"))
    updated_at = models.DateTimeField(auto_now=True, verbose_name=_("Оновлено"))

    class Meta:
        ordering = ("-created_at",)
        verbose_name = _("Скарга")
        verbose_name_plural = _("Скарги")
        constraints = [
            models.CheckConstraint(condition=~Q(full_name=""), name="complaint_name_not_empty"),
            models.CheckConstraint(condition=~Q(message=""), name="complaint_message_not_empty"),
        ]

    def __str__(self):
        return f"{self.full_name} — {self.get_status_display()}"
