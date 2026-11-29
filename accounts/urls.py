"""URL routes for the accounts app (API endpoints under /api/)."""
from django.urls import include, path
from rest_framework.routers import DefaultRouter

from .views import (
    LogoutView,
    NoteViewSet,
    PasswordResetConfirmView,
    PasswordResetRequestView,
    ProfileView,
    RegisterView,
)

router = DefaultRouter()
router.register("notes", NoteViewSet, basename="note")

urlpatterns = [
    path("register/", RegisterView.as_view(), name="register"),
    path("token/logout/", LogoutView.as_view(), name="logout"),
    path("password-reset/", PasswordResetRequestView.as_view(), name="password_reset"),
    path(
        "password-reset/confirm/",
        PasswordResetConfirmView.as_view(),
        name="password_reset_confirm",
    ),
    path("me/", ProfileView.as_view(), name="me"),
    path("", include(router.urls)),
]
