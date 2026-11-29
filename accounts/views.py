"""API views: registration, profile, notes CRUD, logout, and password reset."""
from django.conf import settings
from django.contrib.auth import get_user_model
from django.contrib.auth.tokens import default_token_generator
from django.core.mail import send_mail
from django.utils.encoding import force_bytes
from django.utils.http import urlsafe_base64_encode
from rest_framework import permissions, viewsets
from rest_framework.generics import RetrieveAPIView
from rest_framework.permissions import AllowAny
from rest_framework.renderers import JSONRenderer
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.exceptions import TokenError
from rest_framework_simplejwt.tokens import RefreshToken

from .models import Note
from .serializers import (
    LogoutSerializer,
    NoteSerializer,
    PasswordResetConfirmSerializer,
    PasswordResetRequestSerializer,
    RegisterSerializer,
    UserSerializer,
)

User = get_user_model()


class RegisterView(APIView):
    """Creates a new user account. Public (``AllowAny``)."""

    permission_classes = [AllowAny]
    renderer_classes = [JSONRenderer]

    def post(self, request):
        """Register a user from username, email, and matching passwords.

        :param request: POST body handled by :class:`RegisterSerializer`.
        :return: ``201`` with the new user, or ``400`` with field errors.
        """
        serializer = RegisterSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()
        return Response(UserSerializer(user).data, status=201)


class ProfileView(RetrieveAPIView):
    """Returns the authenticated user's profile. Requires authentication."""

    serializer_class = UserSerializer

    def get_object(self):
        """Return the user making the request rather than a lookup by id."""
        return self.request.user


class PasswordResetRequestView(APIView):
    """Emails a password-reset link to a matching account. Public.

    The response is identical whether or not the email exists, to avoid
    account enumeration.
    """

    permission_classes = [AllowAny]
    renderer_classes = [JSONRenderer]

    def post(self, request):
        """Send a reset email for the given address.

        :param request: POST body with an ``email`` field.
        :return: ``200`` with a generic detail message.
        """
        serializer = PasswordResetRequestSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = User.objects.filter(email=serializer.validated_data["email"]).first()
        if user:
            uid = urlsafe_base64_encode(force_bytes(user.pk))
            token = default_token_generator.make_token(user)
            reset_link = (
                f"{settings.FRONTEND_URL}/reset-password?uid={uid}&token={token}"
            )
            send_mail(
                subject="Password reset",
                message=(
                    "You requested a password reset.\n\n"
                    f"Open this link to choose a new password:\n{reset_link}\n\n"
                    "If you did not request this, you can ignore this email."
                ),
                from_email=None,
                recipient_list=[user.email],
                fail_silently=False,
            )
        return Response(
            {"detail": "If that email belongs to an account, a reset link has been sent."},
            status=200,
        )


class PasswordResetConfirmView(APIView):
    """Completes a password reset from a uid/token pair. Public."""

    permission_classes = [AllowAny]
    renderer_classes = [JSONRenderer]

    def post(self, request):
        """Set a new password after validating the reset link.

        :param request: POST body with ``uid``, ``token``, ``password``, and
            ``password2``, handled by :class:`PasswordResetConfirmSerializer`.
        :return: ``200`` on success; ``400`` for a bad link or weak password.
        """
        serializer = PasswordResetConfirmSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response({"detail": "Password has been reset."}, status=200)


class LogoutView(APIView):
    """Blacklists a refresh token so it can no longer be used. Requires authentication."""

    def post(self, request):
        """Blacklist the supplied refresh token.

        :param request: POST body with a ``refresh`` token string.
        :return: ``200`` on success; ``400`` if the token is invalid,
            expired, or already blacklisted.
        """
        serializer = LogoutSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        try:
            RefreshToken(serializer.validated_data["refresh"]).blacklist()
        except TokenError:
            return Response({"detail": "Invalid or expired token."}, status=400)
        return Response({"detail": "Logged out."}, status=200)


class NoteViewSet(viewsets.ModelViewSet):
    """Full CRUD for the authenticated user's notes, scoped to their owner.

    Supported actions: ``list``, ``create``, ``retrieve``, ``update``,
    ``partial_update``, ``destroy``. Objects belonging to other users are
    invisible (they read as ``404``).
    """

    serializer_class = NoteSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        """Return only notes owned by the requesting user."""
        return Note.objects.filter(owner=self.request.user)

    def perform_create(self, serializer):
        """Save the new note with the requesting user as its owner."""
        serializer.save(owner=self.request.user)
