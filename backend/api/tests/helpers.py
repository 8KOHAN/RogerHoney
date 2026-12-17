"""Reusable test-data factories for catalog API tests."""

from catalog.models import CatalogLanguage, Category, CategoryTranslation, Product, ProductTranslation

def create_category(name, slug, description="", parent=None):
    category = Category.objects.create(slug=slug, parent=parent)
    language = CatalogLanguage.objects.get(code="uk")
    CategoryTranslation.objects.create(
        category=category,
        language=language,
        name=name,
        description=description,
    )
    return category

def create_product(name, description, price, *, categories=()):
    product = Product.objects.create(price=price)
    language = CatalogLanguage.objects.get(code="uk")
    ProductTranslation.objects.create(
        product=product,
        language=language,
        name=name,
        description=description,
    )
    if categories:
        product.categories.set(categories)
    return product
