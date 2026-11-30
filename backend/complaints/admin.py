from django.contrib import admin

from .models import Complaint


@admin.register(Complaint)
class ComplaintAdmin(admin.ModelAdmin):
    list_display = ("id", "full_name", "topic", "status", "created_at")
    list_filter = ("status", "topic", "created_at")
    search_fields = ("full_name", "email", "order_number", "message")
    readonly_fields = ("created_at", "updated_at")
