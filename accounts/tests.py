from django.contrib.auth.models import User
from rest_framework.test import APITestCase

from accounts.models import Note


class AuthTests(APITestCase):
    def setUp(self):
        self.credentials = {
            "username": "alice",
            "email": "a@example.com",
            "password": "s3cretpass42",
        }

    def test_register(self):
        response = self.client.post(
            "/api/register/",
            {
                "username": self.credentials["username"],
                "email": self.credentials["email"],
                "password": self.credentials["password"],
                "password2": self.credentials["password"],
            },
        )
        self.assertEqual(response.status_code, 201)
        self.assertTrue(User.objects.filter(username="alice").exists())

    def test_register_password_mismatch(self):
        response = self.client.post(
            "/api/register/",
            {
                "username": "bob",
                "email": "b@example.com",
                "password": "s3cretpass42",
                "password2": "different",
            },
        )
        self.assertEqual(response.status_code, 400)

    def test_obtain_token(self):
        User.objects.create_user(**self.credentials)
        response = self.client.post(
            "/api/token/",
            {"username": self.credentials["username"], "password": self.credentials["password"]},
        )
        self.assertEqual(response.status_code, 200)
        self.assertIn("access", response.data)
        self.assertIn("refresh", response.data)

    def test_me_requires_authentication(self):
        response = self.client.get("/api/me/")
        self.assertEqual(response.status_code, 401)

    def test_me_with_token(self):
        User.objects.create_user(**self.credentials)
        token = self.client.post(
            "/api/token/",
            {"username": self.credentials["username"], "password": self.credentials["password"]},
        ).data["access"]
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {token}")
        response = self.client.get("/api/me/")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["username"], "alice")

    def test_notes_scoped_to_owner(self):
        alice = User.objects.create_user(**self.credentials)
        other = User.objects.create_user(username="bob", password="s3cretpass42")
        Note.objects.create(owner=other, title="bob note")
        Note.objects.create(owner=alice, title="alice note")

        token = self.client.post(
            "/api/token/",
            {"username": self.credentials["username"], "password": self.credentials["password"]},
        ).data["access"]
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {token}")

        response = self.client.get("/api/notes/")
        self.assertEqual(response.status_code, 200)
        self.assertEqual([n["title"] for n in response.data], ["alice note"])

        create = self.client.post("/api/notes/", {"title": "new", "body": "x"})
        self.assertEqual(create.status_code, 201)
        self.assertEqual(create.data["owner"], "alice")
