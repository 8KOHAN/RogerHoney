import json

from django.contrib.auth import authenticate, login, logout
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError
from django.core.validators import validate_email
from django.db import IntegrityError, transaction
from django.http import JsonResponse
from django.middleware.csrf import get_token
from django.views.decorators.csrf import csrf_protect, ensure_csrf_cookie
from django.views.decorators.http import require_GET, require_POST, require_http_methods

from .models import User


def _read_payload(request):
    try:
        payload = json.loads(request.body or b"{}")
    except (json.JSONDecodeError, UnicodeDecodeError):
        return None
    return payload if isinstance(payload, dict) else None


def _error(message, status=400, fields=None):
    body = {"detail": message}
    if fields:
        body["errors"] = fields
    return JsonResponse(body, status=status)


def user_payload(user):
    return {
        "id": user.pk,
        "username": user.username,
        "email": user.email,
        "first_name": user.first_name,
        "last_name": user.last_name,
        "role": user.role,
        "loves_bees": user.loves_bees,
        "can_comment": user.can_comment,
        "avatar_background": user.avatar_background,
        "avatar_letter": user.avatar_letter,
    }


@ensure_csrf_cookie
@require_GET
def csrf_token(request):
    """Issue a CSRF cookie before the frontend sends state-changing requests."""
    return JsonResponse({"csrfToken": get_token(request)})


@ensure_csrf_cookie
@csrf_protect
@require_POST
def register(request):
    payload = _read_payload(request)
    if payload is None:
        return _error("Некоректний JSON-запит.")

    username = str(payload.get("username", "")).strip()
    email = str(payload.get("email", "")).strip().lower()
    first_name = str(payload.get("first_name", "")).strip()
    password = payload.get("password", "")
    password_confirm = payload.get("password_confirm", "")
    loves_bees = payload.get("loves_bees") is True

    errors = {}
    if len(username) < 3:
        errors["username"] = "Ім'я користувача має містити щонайменше 3 символи."
    elif len(username) > 150:
        errors["username"] = "Ім'я користувача не може бути довшим за 150 символів."
    elif not username.replace("_", "").replace(".", "").isalnum():
        errors["username"] = "Використовуйте літери, цифри, крапку або підкреслення."
    elif User.objects.filter(username__iexact=username).exists():
        errors["username"] = "Це ім'я користувача вже зайняте."

    if not email or len(email) > 254:
        errors["email"] = "Вкажіть коректну електронну пошту довжиною до 254 символів."
    else:
        try:
            validate_email(email)
        except ValidationError:
            errors["email"] = "Вкажіть коректну електронну пошту."
        if "email" not in errors and User.objects.filter(email__iexact=email).exists():
            errors["email"] = "Ця електронна пошта вже використовується."

    if len(first_name) > 150:
        errors["first_name"] = "Ім'я не може бути довшим за 150 символів."

    if not isinstance(password, str) or not password:
        errors["password"] = "Вкажіть пароль."
    elif password != password_confirm:
        errors["password_confirm"] = "Паролі не збігаються."

    if not loves_bees:
        errors["loves_bees"] = "Підтвердіть, що ви любите бджіл, щоб створити обліковий запис."

    candidate = User(username=username, email=email, first_name=first_name)
    if isinstance(password, str) and password:
        try:
            validate_password(password, user=candidate)
        except ValidationError as exc:
            errors["password"] = list(exc.messages)

    if errors:
        return _error("Перевірте дані форми.", fields=errors)

    try:
        with transaction.atomic():
            user = User.objects.create_user(
                username=username,
                email=email,
                password=password,
                first_name=first_name,
                role=User.Role.USER,
                loves_bees=True,
            )
    except IntegrityError:
        return _error(
            "Користувач із такими даними вже існує.",
            status=409,
        )

    login(request, user)
    get_token(request)
    return JsonResponse({"user": user_payload(user)}, status=201)


@ensure_csrf_cookie
@csrf_protect
@require_POST
def login_view(request):
    payload = _read_payload(request)
    if payload is None:
        return _error("Некоректний JSON-запит.")

    identifier = str(payload.get("identifier", "")).strip()
    password = payload.get("password", "")
    if not identifier or not isinstance(password, str) or not password:
        return _error("Вкажіть ім'я користувача або пошту та пароль.")

    username = identifier
    if "@" in identifier:
        match = User.objects.filter(email__iexact=identifier).only("username").first()
        username = match.username if match else identifier

    user = authenticate(request, username=username, password=password)
    if user is None:
        return _error("Неправильні дані для входу.", status=401)
    if not user.is_active:
        return _error("Цей обліковий запис деактивовано.", status=403)
    if not user.loves_bees:
        return _error("Для входу потрібно підтвердити любов до бджіл.", status=403)

    login(request, user)
    get_token(request)
    return JsonResponse({"user": user_payload(user)})


@csrf_protect
@require_POST
def logout_view(request):
    if not request.user.is_authenticated:
        return _error("Ви вже вийшли із системи.", status=401)
    logout(request)
    response = JsonResponse({"detail": "Ви вийшли із системи."})
    response.delete_cookie("csrftoken", samesite="Lax")
    return response


@ensure_csrf_cookie
@csrf_protect
@require_http_methods(["GET", "PATCH"])
def current_user(request):
    if not request.user.is_authenticated:
        return _error("Потрібно увійти в систему.", status=401)

    if request.method == "PATCH":
        payload = _read_payload(request)
        if payload is None:
            return _error("Некоректний JSON-запит.")

        allowed_backgrounds = {value for value, _label in User._meta.get_field("avatar_background").choices}
        errors = {}
        updates = {}

        if "email" in payload:
            email = str(payload.get("email", "")).strip().lower()
            if not email or len(email) > 254:
                errors["email"] = "Вкажіть коректну електронну пошту довжиною до 254 символів."
            else:
                try:
                    validate_email(email)
                except ValidationError:
                    errors["email"] = "Вкажіть коректну електронну пошту."
                if "email" not in errors and User.objects.filter(email__iexact=email).exclude(pk=request.user.pk).exists():
                    errors["email"] = "Ця електронна пошта вже використовується іншим користувачем."
                if "email" not in errors:
                    updates["email"] = email

        if "first_name" in payload:
            first_name = str(payload.get("first_name", "")).strip()
            if len(first_name) > 150:
                errors["first_name"] = "Ім'я не може бути довшим за 150 символів."
            else:
                updates["first_name"] = first_name

        if "avatar_background" in payload:
            background = str(payload.get("avatar_background", "")).strip()
            if background not in allowed_backgrounds:
                errors["avatar_background"] = "Оберіть один із доступних кольорів аватара."
            else:
                updates["avatar_background"] = background

        if "avatar_letter" in payload:
            letter = str(payload.get("avatar_letter", "")).strip().upper()
            if len(letter) != 1 or not letter.isalnum():
                errors["avatar_letter"] = "Вкажіть одну літеру або цифру для аватара."
            else:
                updates["avatar_letter"] = letter

        if errors:
            return _error("Перевірте налаштування профілю.", fields=errors)
        if updates:
            try:
                with transaction.atomic():
                    for field, value in updates.items():
                        setattr(request.user, field, value)
                    request.user.save(update_fields=tuple(updates.keys()))
            except IntegrityError:
                return _error(
                    "Ця електронна пошта вже використовується іншим користувачем.",
                    status=409,
                    fields={"email": "Оберіть іншу електронну пошту."},
                )

    return JsonResponse({"user": user_payload(request.user)})
