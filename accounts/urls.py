from django.urls import include, path
from rest_framework.routers import DefaultRouter

from .views import NoteViewSet, ProfileView, RegisterView

router = DefaultRouter()
router.register("notes", NoteViewSet, basename="note")

urlpatterns = [
    path("register/", RegisterView.as_view(), name="register"),
    path("me/", ProfileView.as_view(), name="me"),
    path("", include(router.urls)),
]
