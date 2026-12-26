"""Translate known API-generated messages while leaving user content untouched."""
from __future__ import annotations

import json

from django.utils import translation
from django.utils.deprecation import MiddlewareMixin


# Keys are the original Ukrainian validation/operation messages used by the API.
# New messages should be added here when introducing a new language-specific API message.
EN_MESSAGES = {
    "URL-код уже використовується.": "This URL slug is already in use.",
    "Не можна створити циклічний зв'язок між категоріями.": "Categories cannot form a cycle.",
    "Вкажіть одиницю виміру: г, кг, мл, л, шт. тощо.": "Enter a unit of measure, such as g, kg, ml, l, or pcs.",
    "Некоректні структуровані дані.": "The structured data is invalid.",
    "Оберіть щонайменше одну категорію.": "Select at least one category.",
    "Категорію не можна вибирати двічі.": "A category cannot be selected more than once.",
    "Ціна має бути більшою за нуль.": "The price must be greater than zero.",
    "Зображення не може перевищувати 5 МБ.": "An image cannot exceed 5 MB.",
    "Кожне зображення не може перевищувати 5 МБ.": "Each image cannot exceed 5 MB.",
    "Один варіант не можна передавати двічі.": "A variant cannot be submitted more than once.",
    "Новий товар не може посилатися на наявні варіанти.": "A new product cannot reference existing variants.",
    "Один із варіантів належить іншому товару.": "One of the variants belongs to another product.",
    "Залиште щонайменше один доступний варіант фасування.": "Keep at least one available package variant.",
    "Галерея має бути списком зображень.": "The gallery must be a list of images.",
    "До одного товару можна додати не більше 10 зображень.": "A product can have no more than 10 images.",
    "Некоректний елемент галереї.": "The gallery contains an invalid item.",
    "Кожне фото має бути наявним, новим або успадкованим з попередньої версії.": "Each image must be existing, newly uploaded, or retained from the previous version.",
    "Некоректний ідентифікатор фото.": "The image identifier is invalid.",
    "Некоректний індекс нового фото.": "The new image index is invalid.",
    "Невідомий тип старого зображення.": "The legacy image type is unknown.",
    "Старий файл зображення вже недоступний.": "The legacy image file is no longer available.",
    "Старе посилання на зображення вже недоступне.": "The legacy image URL is no longer available.",
    "Фото не можна додавати до галереї двічі.": "An image cannot be added to the gallery twice.",
    "Для нового товару не можна передавати чужі фото.": "A new product cannot reference another product's images.",
    "Одне з фото належить іншому товару або вже видалене.": "An image belongs to another product or has already been deleted.",
    "Нове фото не можна додавати двічі.": "A new image cannot be added twice.",
    "Не всі завантажені файли присутні в порядку галереї.": "Not all uploaded files are included in the gallery order.",
    "Старе зображення не можна додавати двічі.": "A legacy image cannot be added twice.",
    "Вкажіть ціну або додайте варіант фасування з ціною.": "Enter a price or add a priced package variant.",
    "Вкажіть ім'я щонайменше з двох символів.": "Enter a name containing at least two characters.",
    "Опишіть ситуацію щонайменше 10 символами.": "Describe the situation using at least 10 characters.",
    "Коментар має містити щонайменше 2 символи.": "A comment must contain at least 2 characters.",
    "Відповідь має стосуватися того самого товару.": "A reply must belong to the same product as its parent comment.",
    "Для вашого облікового запису тимчасово вимкнено можливість залишати коментарі.": "Commenting has been temporarily disabled for your account.",
    "Вкажіть коректний ID категорії.": "Enter a valid category ID.",
    "Передайте логічне значення can_comment.": "Provide a boolean value for can_comment.",
    "Такої категорії не існує.": "This category does not exist.",
    "Спочатку перемістіть або видаліть товари цієї категорії.": "Move or delete the products in this category first.",
    "Категорію не можна видалити, поки на неї посилаються інші записи.": "The category cannot be deleted while other records reference it.",
    "Ця дія доступна лише адміністратору.": "This action is available to administrators only.",
    "Ви можете змінювати лише власні коментарі.": "You can only edit or delete your own comments.",
    "Вкажіть ім'я користувача.": "Enter a username.",
    "Ім'я користувача має містити щонайменше 3 символи.": "The username must contain at least 3 characters.",
    "Ім'я користувача не може бути довшим за 150 символів.": "The username cannot exceed 150 characters.",
    "Вкажіть електронну пошту.": "Enter an email address.",
    "Вкажіть коректну електронну пошту.": "Enter a valid email address.",
    "Електронна пошта не може бути довшою за 254 символи.": "The email address cannot exceed 254 characters.",
    "Ім'я не може бути довшим за 150 символів.": "The name cannot exceed 150 characters.",
    "Вкажіть пароль.": "Enter a password.",
    "Підтвердіть пароль.": "Confirm the password.",
    "Підтвердіть, що ви любите бджіл.": "Confirm that you love bees.",
    "Використовуйте літери, цифри, крапку або підкреслення.": "Use letters, numbers, periods, or underscores.",
    "Це ім'я користувача вже зайняте.": "This username is already taken.",
    "Ця електронна пошта вже використовується.": "This email address is already in use.",
    "Паролі не збігаються.": "The passwords do not match.",
    "Підтвердіть, що ви любите бджіл, щоб створити обліковий запис.": "Confirm that you love bees to create an account.",
    "Неправильні дані для входу.": "The login details are incorrect.",
    "Цей обліковий запис деактивовано.": "This account has been deactivated.",
    "Для входу потрібно підтвердити любов до бджіл.": "You must confirm that you love bees to sign in.",
    "Оберіть один із доступних кольорів аватара.": "Choose one of the available avatar colors.",
    "Вкажіть одну літеру або цифру для аватара.": "Enter one letter or digit for the avatar.",
    "Ця електронна пошта вже використовується іншим користувачем.": "This email address is already used by another user.",
    "Перевірте дані форми.": "Check the form data.",
    "Користувач із такими даними вже існує.": "A user with these details already exists.",
    "Вкажіть ім'я користувача або пошту та пароль.": "Enter your username or email address and password.",
    "Ви вже вийшли із системи.": "You are already signed out.",
    "Ви вийшли із системи.": "You have signed out.",
    "Потрібно увійти в систему.": "You need to sign in.",
    "Перевірте налаштування профілю.": "Check the profile settings.",
    "Оберіть іншу електронну пошту.": "Choose another email address.",
    "Вкажіть код мови формату uk, en або pt-BR.": "Enter a language code such as uk, en, or pt-BR.",
    "Мова з таким кодом уже існує.": "A language with this code already exists.",
    "Системну мову не можна видалити.": "A system language cannot be deleted.",
    "Спочатку видаліть переклади цієї мови або деактивуйте її.": "Delete this language's translations first or deactivate it.",
    "Код системної мови не можна змінювати.": "The code of a system language cannot be changed.",
    "Системну мову не можна деактивувати.": "A system language cannot be deactivated.",
    "Оберіть активну мову каталогу.": "Choose an active catalog language.",
    "Переклад для однієї мови можна передати лише один раз.": "Only one translation per language may be submitted.",
    "Українська назва категорії обов'язкова.": "The Ukrainian category name is required.",
    "Українська назва товару обов'язкова.": "The Ukrainian product name is required.",
}


def _translate_value(value, language_code):
    if language_code != "en":
        return value
    if isinstance(value, str):
        return EN_MESSAGES.get(value, value)
    if isinstance(value, list):
        return [_translate_value(item, language_code) for item in value]
    if isinstance(value, tuple):
        return [_translate_value(item, language_code) for item in value]
    if isinstance(value, dict):
        return {key: _translate_value(item, language_code) for key, item in value.items()}
    return value


class ApiResponseLocalizationMiddleware(MiddlewareMixin):
    """Localize mapped API messages in both DRF errors and explicit JSON responses."""

    def process_response(self, request, response):
        if not request.path.startswith("/api/"):
            return response
        if "application/json" not in response.get("Content-Type", ""):
            return response
        try:
            payload = json.loads(response.content.decode(response.charset or "utf-8"))
        except (UnicodeDecodeError, json.JSONDecodeError, AttributeError):
            return response

        active_language = (translation.get_language() or "uk").lower().replace("_", "-")
        language_code = "en" if active_language.split("-", 1)[0] == "en" else "uk"

        # Error payloads contain server-authored validation messages, so those
        # can be mapped recursively. Successful payloads may contain arbitrary
        # user content (comments, names, descriptions); only translate an
        # explicitly server-authored top-level `detail` message there.
        if response.status_code >= 400:
            translated = _translate_value(payload, language_code)
        elif isinstance(payload, dict) and "detail" in payload:
            translated = dict(payload)
            translated["detail"] = _translate_value(payload["detail"], language_code)
        else:
            translated = payload

        if translated != payload:
            response.content = json.dumps(translated, ensure_ascii=False).encode(response.charset or "utf-8")
            if hasattr(response, "headers"):
                response.headers.pop("Content-Length", None)
            else:
                response["Content-Length"] = str(len(response.content))
        return response
