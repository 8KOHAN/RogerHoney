"""DRF views for session authentication and account profile management."""

from django.contrib.auth import login, logout
from django.db import IntegrityError, transaction
from django.middleware.csrf import get_token
from django.utils.decorators import method_decorator
from django.views.decorators.csrf import csrf_protect, ensure_csrf_cookie
from rest_framework import status
from rest_framework.authentication import SessionAuthentication
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView

from .serializers import LoginSerializer, ProfileSerializer, RegisterSerializer, UserSerializer


@method_decorator(csrf_protect, name="dispatch")
@method_decorator(ensure_csrf_cookie, name="dispatch")
class CsrfProtectedAPIView(APIView):
    """Protect unsafe requests and issue the CSRF cookie used by the SPA."""

    authentication_classes = (SessionAuthentication,)
    permission_classes = (AllowAny,)


def validation_error_response(detail, serializer):
    return Response(
        {"detail": detail, "errors": serializer.errors},
        status=status.HTTP_400_BAD_REQUEST,
    )


class CsrfTokenView(CsrfProtectedAPIView):
    """Return a CSRF token and set its cookie on the response."""

    def get(self, request):
        return Response({"csrfToken": get_token(request._request)})


class RegisterView(CsrfProtectedAPIView):
    """Register a regular user and create an authenticated session."""

    def post(self, request):
        serializer = RegisterSerializer(data=request.data)
        if not serializer.is_valid():
            return validation_error_response("Перевірте дані форми.", serializer)

        try:
            with transaction.atomic():
                user = serializer.save()
        except IntegrityError:
            return Response(
                {"detail": "Користувач із такими даними вже існує."},
                status=status.HTTP_409_CONFLICT,
            )

        login(request._request, user)
        get_token(request._request)
        return Response({"user": UserSerializer(user).data}, status=status.HTTP_201_CREATED)


class LoginView(CsrfProtectedAPIView):
    """Create a session for a user authenticated by username or email."""

    def post(self, request):
        serializer = LoginSerializer(data=request.data, context={"request": request})
        if not serializer.is_valid():
            return validation_error_response(
                "Вкажіть ім'я користувача або пошту та пароль.",
                serializer,
            )

        user = serializer.validated_data["user"]
        login(request._request, user)
        get_token(request._request)
        return Response({"user": UserSerializer(user).data})


class LogoutView(CsrfProtectedAPIView):
    """End the current session."""

    def post(self, request):
        if not request.user.is_authenticated:
            return Response(
                {"detail": "Ви вже вийшли із системи."},
                status=status.HTTP_401_UNAUTHORIZED,
            )

        logout(request._request)
        response = Response({"detail": "Ви вийшли із системи."})
        response.delete_cookie("csrftoken", samesite="Lax")
        return response


class CurrentUserView(CsrfProtectedAPIView):
    """Read and update the profile of the currently authenticated user."""

    def get(self, request):
        if not request.user.is_authenticated:
            return Response(
                {"detail": "Потрібно увійти в систему."},
                status=status.HTTP_401_UNAUTHORIZED,
            )
        return Response({"user": UserSerializer(request.user).data})

    def patch(self, request):
        if not request.user.is_authenticated:
            return Response(
                {"detail": "Потрібно увійти в систему."},
                status=status.HTTP_401_UNAUTHORIZED,
            )

        serializer = ProfileSerializer(request.user, data=request.data, partial=True)
        if not serializer.is_valid():
            return validation_error_response("Перевірте налаштування профілю.", serializer)

        try:
            with transaction.atomic():
                user = serializer.save()
        except IntegrityError:
            return Response(
                {
                    "detail": "Ця електронна пошта вже використовується іншим користувачем.",
                    "errors": {"email": ["Оберіть іншу електронну пошту."]},
                },
                status=status.HTTP_409_CONFLICT,
            )

        return Response({"user": UserSerializer(user).data})
