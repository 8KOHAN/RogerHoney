from decimal import Decimal, InvalidOperation

from django import template

register = template.Library()


@register.filter
def format_price(value):
    try:
        amount = Decimal(str(value))
    except (InvalidOperation, TypeError, ValueError):
        return value
    rendered = f"{amount:,.2f}".replace(",", " ")
    if rendered.endswith(".00"):
        rendered = rendered[:-3]
    return f"{rendered} ₴"
