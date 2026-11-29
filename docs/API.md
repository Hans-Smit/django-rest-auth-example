# API Documentation

Concise, high-level reference for the HTTP API. All requests and responses are JSON (`Content-Type: application/json`).

Base URL: `http://localhost:8000/api` (development). In Docker, the app is served at `http://localhost:8080` and the frontend proxies `/api` to the backend.

## Authentication

The API uses JSON Web Tokens (via SimpleJWT):

1. **Obtain tokens** — `POST /api/token/` with username + password returns `access` (30 min) and `refresh` (7 days) tokens.
2. **Use the access token** — send it on every protected request as `Authorization: Bearer <access>`.
3. **Refresh** — when the access token expires, `POST /api/token/refresh/` with the `refresh` token returns a new access token. Refresh tokens are **rotated** on use, and the old one is **blacklisted**.
4. **Logout** — `POST /api/token/logout/` blacklists the supplied `refresh` token so it can never be used again.

All endpoints are authenticated (`IsAuthenticated`) except: register, token obtain/refresh, and password reset.

## Endpoints

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| POST | `/api/register/` | – | Create an account |
| POST | `/api/token/` | – | Obtain access + refresh tokens |
| POST | `/api/token/refresh/` | – | Exchange refresh token for new tokens |
| POST | `/api/token/logout/` | Yes | Blacklist a refresh token (logout) |
| POST | `/api/password-reset/` | – | Request a reset email |
| POST | `/api/password-reset/confirm/` | – | Set a new password with uid + token |
| GET | `/api/me/` | Yes | Current user profile |
| GET / POST | `/api/notes/` | Yes | List / create your notes |
| GET / PUT / PATCH / DELETE | `/api/notes/<id>/` | Yes | Retrieve / update / delete one note |

## Auth & account

### Register

```json
// POST /api/register/
{"username": "alice", "email": "a@example.com", "password": "s3cretpass42", "password2": "s3cretpass42"}
```
`201 Created` → `{"id": 1, "username": "alice", "email": "a@example.com", "first_name": "", "last_name": ""}`

### Obtain tokens

```json
// POST /api/token/
{"username": "alice", "password": "s3cretpass42"}
```
`200 OK` → `{"access": "…", "refresh": "…"}`

### Refresh

```json
// POST /api/token/refresh/
{"refresh": "<refresh token>"}
```
`200 OK` → `{"access": "…", "refresh": "…"}` (new rotated pair)

### Logout

```json
// POST /api/token/logout/   (Authorization: Bearer <access>)
{"refresh": "<refresh token>"}
```
`200 OK` → `{"detail": "Logged out."}` · `400` if the token is invalid or already blacklisted.

### Profile

```json
// GET /api/me/   (Authorization: Bearer <access>)
```
`200 OK` → `{"id": 1, "username": "alice", "email": "a@example.com", "first_name": "", "last_name": ""}`

## Password reset

1. `POST /api/password-reset/` with `{"email": "a@example.com"}`.
   Always returns `200 OK` → `{"detail": "If that email belongs to an account, a reset link has been sent."}` (enumeration-safe). In development the email is printed to the console; the link is `{FRONTEND_URL}/reset-password?uid=…&token=…`.
2. `POST /api/password-reset/confirm/` with the `uid` and `token` from the link plus the new password:

```json
{"uid": "<uid>", "token": "<token>", "password": "new-pass-123", "password2": "new-pass-123"}
```
`200 OK` → `{"detail": "Password has been reset."}` · `400` for an invalid/expired token or a weak password. Tokens are single-use and expire (Django's default token generator).

## Notes

Notes are scoped to the authenticated user — you only ever see and can only modify your own.

```json
{
  "id": 1,
  "owner": "alice",
  "title": "Groceries",
  "body": "Milk, eggs, coffee",
  "created_at": "2025-01-01T12:00:00Z",
  "updated_at": "2025-01-01T12:00:00Z"
}
```

- `GET /api/notes/` → `200` with a list
- `POST /api/notes/` with `{"title": "Groceries", "body": "…"}` → `201` (owner is set automatically)
- `GET /api/notes/<id>/` → `200` · `404` if it doesn't exist or belongs to another user
- `PUT` / `PATCH /api/notes/<id>/` → `200`
- `DELETE /api/notes/<id>/` → `204`

## Errors

DRF's standard error shape is used: field errors as an object, non-field errors under `detail` or `non_field_errors`, with `400` (validation), `401` (missing/expired/invalid token), `403` (insufficient permissions), `404` (not found or not owned).

```json
{"password": ["Passwords do not match."]}
{"detail": "Given token not valid for any token type", "code": "token_not_valid"}
```

## Frontend API client

The React frontend in `frontend/src` talks to these endpoints through a shared axios instance (`src/api.ts`) that stores tokens in `localStorage`, attaches the `Authorization` header automatically, retries once through `/api/token/refresh/` on a `401`, and centralizes error extraction (`firstErrorMessage`). Types are in `src/types.ts`; the auth flow lives in `src/auth.tsx` and `src/useAuth.ts`.
