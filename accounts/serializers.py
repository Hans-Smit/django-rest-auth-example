"""DRF serializers for registration, profile, notes, logout, and password reset."""
from django.contrib.auth import get_user_model
from django.contrib.auth.password_validation import validate_password
from django.contrib.auth.tokens import default_token_generator
from django.utils.encoding import force_bytes, force_str
from django.utils.http import urlsafe_base64_decode, urlsafe_base64_encode
from rest_framework import serializers

from .models import Note

User = get_user_model()


class UserSerializer(serializers.ModelSerializer):
    """Read-only representation of a user (id, username, email, names)."""

    class Meta:
        model = User
        fields = ["id", "username", "email", "first_name", "last_name"]


class RegisterSerializer(serializers.ModelSerializer):
    """Creates a new user from a username, email, and matching passwords.

    :ivar password: Chosen password, write-only.
    :ivar password2: Confirmation; must equal ``password``.
    """

    password = serializers.CharField(write_only=True, style={"input_type": "password"})
    password2 = serializers.CharField(write_only=True, style={"input_type": "password"})

    class Meta:
        model = User
        fields = ["username", "email", "password", "password2"]

    def validate(self, attrs):
        """Reject submissions whose password fields do not match."""
        if attrs["password"] != attrs["password2"]:
            raise serializers.ValidationError({"password": "Passwords do not match."})
        return attrs

    def create(self, validated_data):
        """Create the user, hashing ``password`` and dropping ``password2``."""
        validated_data.pop("password2")
        return User.objects.create_user(**validated_data)


class PasswordResetRequestSerializer(serializers.Serializer):
    """Accepts the ``email`` of an account to send a reset link to."""

    email = serializers.EmailField()


class PasswordResetConfirmSerializer(serializers.Serializer):
    """Sets a new password using the uid/token pair from the reset email.

    :ivar uid: Base64-encoded user id taken from the emailed link.
    :ivar token: One-time token from the emailed link.
    :ivar password: New password, validated by Django's validators.
    :ivar password2: Confirmation; must equal ``password``.
    """

    uid = serializers.CharField()
    token = serializers.CharField()
    password = serializers.CharField(write_only=True, style={"input_type": "password"})
    password2 = serializers.CharField(write_only=True, style={"input_type": "password"})

    def validate_password(self, value):
        """Run Django's password validators on the proposed new password."""
        validate_password(value)
        return value

    def validate(self, attrs):
        """Verify matching passwords and a valid, unexpired uid/token pair.

        :raises serializers.ValidationError: On mismatching passwords, an
            unknown uid, or an invalid/expired token.
        """
        if attrs["password"] != attrs["password2"]:
            raise serializers.ValidationError({"password": "Passwords do not match."})
        try:
            uid = force_str(urlsafe_base64_decode(attrs["uid"]))
            user = User.objects.get(pk=uid)
        except (TypeError, ValueError, OverflowError, User.DoesNotExist):
            raise serializers.ValidationError({"uid": "Invalid reset link."})
        if not default_token_generator.check_token(user, attrs["token"]):
            raise serializers.ValidationError({"token": "Invalid or expired token."})
        attrs["user"] = user
        return attrs

    def save(self):
        """Hash and store the new password on the validated user."""
        user = self.validated_data["user"]
        user.set_password(self.validated_data["password"])
        user.save()
        return user


class LogoutSerializer(serializers.Serializer):
    """Accepts the ``refresh`` token to blacklist on logout."""

    refresh = serializers.CharField()


class NoteSerializer(serializers.ModelSerializer):
    """Serializes notes; ``owner`` is read-only and set from the request user.

    :ivar owner: Username of the note's owner (read-only).
    """

    owner = serializers.ReadOnlyField(source="owner.username")

    class Meta:
        model = Note
        fields = ["id", "owner", "title", "body", "created_at", "updated_at"]
        read_only_fields = ["id", "owner", "created_at", "updated_at"]
