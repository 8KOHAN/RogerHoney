from django.contrib import admin
from django.contrib.auth.admin import UserAdmin as DjangoUserAdmin

from .models import User


@admin.register(User)
class UserAdmin(DjangoUserAdmin):
    list_display = ("username", "email", "role", "loves_bees", "is_active")
    list_filter = ("role", "loves_bees", "is_active", "is_staff")
    search_fields = ("username", "email", "first_name", "last_name")
    fieldsets = DjangoUserAdmin.fieldsets + (
        ("ROGER HONEY", {"fields": ("role", "loves_bees")}),
    )
    add_fieldsets = DjangoUserAdmin.add_fieldsets + (
        ("Дані облікового запису", {"fields": ("email", "role", "loves_bees")}),
    )
