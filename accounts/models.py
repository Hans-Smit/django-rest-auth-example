"""Data models for the accounts app."""
from django.db import models
from django.conf import settings


class Note(models.Model):
    """A single note owned by a user.

    :ivar owner: The user who created the note; notes are per-user.
    :ivar title: Short title, up to 200 characters.
    :ivar body: Free-form content, may be empty.
    :ivar created_at: Set automatically on creation.
    :ivar updated_at: Set automatically on every save.
    """

    owner = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="notes"
    )
    title = models.CharField(max_length=200)
    body = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return self.title
