"""DRF views for session authentication and account profile management."""

from django.contrib.auth import login, logout
from django.db import IntegrityError, transaction
from django.middleware.csrf import get_token
from django.utils.decorators import method_decorator
from django.views.decorators.csrf import csrf_protect, ensure_csrf_cookie
from drf_spectacular.utils import OpenApiResponse, extend_schema, inline_serializer
from rest_framework import serializers, status
from rest_framework.authentication import SessionAuthentication
from rest_framework.exceptions import AuthenticationFailed
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView

from localization import translate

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

    @extend_schema(
        summary="Get a CSRF token",
        responses={
            200: inline_serializer(
                name="CsrfTokenResponse",
                fields={"csrfToken": serializers.CharField()},
            ),
        },
    )
    def get(self, request):
        return Response({"csrfToken": get_token(request._request)})


class RegisterView(CsrfProtectedAPIView):
    """Register a regular user and create an authenticated session."""

    @extend_schema(
        summary="Register a regular user account",
        request=RegisterSerializer,
        responses={
            201: inline_serializer(
                name="RegisterResponse",
                fields={"user": UserSerializer()},
            ),
            400: OpenApiResponse(description="The registration data is invalid."),
            409: OpenApiResponse(description="The username or email is already in use."),
        },
    )
    def post(self, request):
        serializer = RegisterSerializer(data=request.data)
        if not serializer.is_valid():
            return validation_error_response(translate("auth.registration_details_invalid"), serializer)

        try:
            with transaction.atomic():
                user = serializer.save()
        except IntegrityError:
            return Response(
                {"detail": translate("auth.user_already_exists")},
                status=status.HTTP_409_CONFLICT,
            )

        login(request._request, user)
        get_token(request._request)
        return Response({"user": UserSerializer(user).data}, status=status.HTTP_201_CREATED)


class LoginView(CsrfProtectedAPIView):
    """Create a session for a user authenticated by username or email."""

    @extend_schema(
        summary="Sign in and create a session",
        request=LoginSerializer,
        responses={
            200: inline_serializer(
                name="LoginResponse",
                fields={"user": UserSerializer()},
            ),
            400: OpenApiResponse(description="The login request is invalid."),
            401: OpenApiResponse(description="The credentials are invalid."),
        },
    )
    def post(self, request):
        serializer = LoginSerializer(data=request.data, context={"request": request})
        try:
            is_valid = serializer.is_valid()
        except AuthenticationFailed:
            # SessionAuthentication does not provide a WWW-Authenticate challenge,
            # so DRF would otherwise turn AuthenticationFailed into HTTP 403.
            return Response(
                {"detail": translate("auth.invalid_credentials")},
                status=status.HTTP_401_UNAUTHORIZED,
            )

        if not is_valid:
            return validation_error_response(
                translate("auth.login_details_required"),
                serializer,
            )

        user = serializer.validated_data["user"]
        login(request._request, user)
        get_token(request._request)
        return Response({"user": UserSerializer(user).data})


class LogoutView(CsrfProtectedAPIView):
    """End the current session."""

    @extend_schema(
        summary="Sign out and end the current session",
        responses={
            200: inline_serializer(
                name="LogoutResponse",
                fields={"detail": serializers.CharField()},
            ),
            401: OpenApiResponse(description="There is no active authenticated session."),
        },
    )
    def post(self, request):
        if not request.user.is_authenticated:
            return Response(
                {"detail": translate("auth.already_logged_out")},
                status=status.HTTP_401_UNAUTHORIZED,
            )

        logout(request._request)
        response = Response({"detail": translate("auth.logged_out")})
        response.delete_cookie("csrftoken", samesite="Lax")
        return response


class CurrentUserView(CsrfProtectedAPIView):
    """Read and update the profile of the currently authenticated user."""

    @extend_schema(
        summary="Get the current user's profile",
        responses={
            200: inline_serializer(
                name="CurrentUserResponse",
                fields={"user": UserSerializer()},
            ),
            401: OpenApiResponse(description="Authentication is required."),
        },
    )
    def get(self, request):
        if not request.user.is_authenticated:
            return Response(
                {"detail": translate("auth.login_required")},
                status=status.HTTP_401_UNAUTHORIZED,
            )
        return Response({"user": UserSerializer(request.user).data})

    @extend_schema(
        summary="Update the current user's profile",
        request=ProfileSerializer,
        responses={
            200: inline_serializer(
                name="CurrentUserUpdateResponse",
                fields={"user": UserSerializer()},
            ),
            400: OpenApiResponse(description="The profile data is invalid."),
            401: OpenApiResponse(description="Authentication is required."),
            409: OpenApiResponse(description="The email address is already in use."),
        },
    )
    def patch(self, request):
        if not request.user.is_authenticated:
            return Response(
                {"detail": translate("auth.login_required")},
                status=status.HTTP_401_UNAUTHORIZED,
            )

        serializer = ProfileSerializer(request.user, data=request.data, partial=True)
        if not serializer.is_valid():
            return validation_error_response(translate("auth.profile_invalid"), serializer)

        try:
            with transaction.atomic():
                user = serializer.save()
        except IntegrityError:
            return Response(
                {
                    "detail": translate("auth.profile_email_conflict"),
                    "errors": {"email": [translate("auth.email.choose_another")]},
                },
                status=status.HTTP_409_CONFLICT,
            )

        return Response({"user": UserSerializer(user).data})
