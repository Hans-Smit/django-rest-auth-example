import re

from django.contrib.auth import get_user_model
from django.core import mail
from rest_framework.test import APITestCase

from accounts.models import Note

User = get_user_model()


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


class PasswordResetTests(APITestCase):
    def setUp(self):
        self.credentials = {
            "username": "alice",
            "email": "a@example.com",
            "password": "old-password-42",
        }
        self.user = User.objects.create_user(**self.credentials)

    def request_reset(self):
        return self.client.post(
            "/api/password-reset/", {"email": self.credentials["email"]}
        )

    def extract_uid_and_token(self):
        match = re.search(
            r"uid=([^&]+)&token=([\w-]+)", mail.outbox[0].body
        )
        self.assertIsNotNone(match)
        return {"uid": match.group(1), "token": match.group(2)}

    def test_request_sends_email_with_valid_link(self):
        response = self.request_reset()
        self.assertEqual(response.status_code, 200)
        self.assertEqual(len(mail.outbox), 1)
        self.assertIn("/reset-password?uid=", mail.outbox[0].body)
        self.assertIn("token=", mail.outbox[0].body)

    def test_request_unknown_email_is_generic(self):
        response = self.client.post(
            "/api/password-reset/", {"email": "nobody@example.com"}
        )
        self.assertEqual(response.status_code, 200)
        self.assertEqual(len(mail.outbox), 0)
        self.assertEqual(
            response.data["detail"], self.request_reset().data["detail"]
        )

    def test_confirm_resets_password(self):
        self.request_reset()
        data = self.extract_uid_and_token()
        data["password"] = "brand-new-pass-99"
        data["password2"] = "brand-new-pass-99"
        response = self.client.post("/api/password-reset/confirm/", data)
        self.assertEqual(response.status_code, 200)

        login = self.client.post(
            "/api/token/",
            {"username": "alice", "password": "brand-new-pass-99"},
        )
        self.assertEqual(login.status_code, 200)

        old_login = self.client.post(
            "/api/token/",
            {"username": "alice", "password": "old-password-42"},
        )
        self.assertEqual(old_login.status_code, 401)

    def test_confirm_rejects_invalid_token(self):
        self.request_reset()
        data = self.extract_uid_and_token()
        data["token"] = "bogus-token"
        data["password"] = data["password2"] = "brand-new-pass-99"
        response = self.client.post("/api/password-reset/confirm/", data)
        self.assertEqual(response.status_code, 400)

    def test_confirm_rejects_weak_password(self):
        self.request_reset()
        data = self.extract_uid_and_token()
        data["password"] = data["password2"] = "123"
        response = self.client.post("/api/password-reset/confirm/", data)
        self.assertEqual(response.status_code, 400)


class LogoutTests(APITestCase):
    def setUp(self):
        self.credentials = {
            "username": "alice",
            "email": "a@example.com",
            "password": "s3cretpass42",
        }
        User.objects.create_user(**self.credentials)
        tokens = self.client.post(
            "/api/token/",
            {"username": "alice", "password": "s3cretpass42"},
        ).data
        self.access = tokens["access"]
        self.refresh = tokens["refresh"]

    def test_logout_requires_authentication(self):
        response = self.client.post(
            "/api/token/logout/", {"refresh": self.refresh}
        )
        self.assertEqual(response.status_code, 401)

    def test_logout_blacklists_refresh_token(self):
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {self.access}")
        response = self.client.post(
            "/api/token/logout/", {"refresh": self.refresh}
        )
        self.assertEqual(response.status_code, 200)

        reused = self.client.post(
            "/api/token/refresh/", {"refresh": self.refresh}
        )
        self.assertEqual(reused.status_code, 401)

    def test_logout_with_invalid_token(self):
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {self.access}")
        response = self.client.post(
            "/api/token/logout/", {"refresh": "not-a-token"}
        )
        self.assertEqual(response.status_code, 400)
