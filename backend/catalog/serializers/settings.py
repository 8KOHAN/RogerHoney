"""Serializer for public catalog display settings."""

from rest_framework import serializers

from catalog.models import CatalogSettings


class CatalogSettingsSerializer(serializers.ModelSerializer):
    products_per_page = serializers.IntegerField(min_value=1, max_value=60)

    class Meta:
        model = CatalogSettings
        fields = ("products_per_page", "updated_at")
        read_only_fields = ("updated_at",)
