from django.contrib import admin

from .models import Apiary


@admin.register(Apiary)
class ApiaryAdmin(admin.ModelAdmin):
    list_display = ("name", "location", "hive_count", "established_year")
    search_fields = ("name", "location", "description")
