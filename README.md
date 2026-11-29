# Django REST API with JWT Authentication

A minimal Django REST Framework API with JWT-based authentication, user registration, and a per-user `notes` resource, with a React (Vite) frontend. Managed with [uv](https://docs.astral.sh/uv/).

Full API reference: **[docs/API.md](docs/API.md)**.

## Setup

Requires [uv](https://docs.astral.sh/uv/):

```bash
uv sync
uv run manage.py migrate
uv run manage.py runserver
```

`uv sync` creates a virtualenv from `uv.lock` and installs the exact locked versions. Prefer `uv run` over plain `python` so commands execute inside that environment.

No uv? Any pip workflow still works via `pyproject.toml` (e.g. `pip install -e .` or `pip install django djangorestframework djangorestframework-simplejwt`).

## Frontend

A TypeScript React app lives in `frontend/`, built with the [Vite+](https://viteplus.dev/) unified toolchain (`vp dev`, `vp build`, `vp check`, `vp test`). It talks to the API through a dev proxy (`/api` → `http://127.0.0.1:8000`), so no CORS setup is needed in development.

```bash
cd frontend
npm install
npm run dev        # http://localhost:5173  (script runs `vp dev`)
```

Run the Django server in a second terminal (`uv run manage.py runserver`) and open http://localhost:5173.

Features: register, login (JWT), logout with refresh-token blacklisting, and full CRUD on notes. Password reset uses `/forgot-password` to request the email and `/reset-password?uid=…&token=…` to set the new password — the emailed link points at this page via `FRONTEND_URL` in `config/settings.py`.

For production, `npm run build` outputs static files to `frontend/dist/`; serve them from any static host or Django and point the API base at the backend origin.

## Docker

Runs the whole stack with two containers:

- **`api`** — Django under gunicorn, with uv-installed locked dependencies, whitenoise for static files, and SQLite persisted on a volume
- **`web`** — nginx serving the built React app (SPA routing via `try_files`) and proxying `/api/`, `/admin/`, and `/static/` to the API

```bash
SECRET_KEY=$(python3 -c "import secrets; print(secrets.token_urlsafe(50))") docker compose up --build
```

Then open http://localhost:8080. The app proxies API calls, so no CORS setup is needed.

Environment (set in `compose.yaml` or your shell): `SECRET_KEY` (required in production), `DEBUG` (disabled in compose), `ALLOWED_HOSTS`, `CSRF_TRUSTED_ORIGINS`, `DATABASE_PATH` (SQLite location; use a managed Postgres by changing `DATABASES` for real deployments).

## Endpoints

See [docs/API.md](docs/API.md) for request/response details, error formats, and the auth flow.

| Method | Path                  | Auth required | Description                     |
|--------|-----------------------|---------------|---------------------------------|
| POST   | `/api/register/`      | No            | Create an account               |
| POST   | `/api/token/`         | No            | Get access + refresh JWT        |
| POST   | `/api/token/refresh/` | No            | Refresh an access token         |
| POST   | `/api/token/logout/`  | Yes           | Blacklist a refresh token (logout) |
| POST   | `/api/password-reset/` | No           | Request a password reset email  |
| POST   | `/api/password-reset/confirm/` | No    | Set a new password (uid + token) |
| GET    | `/api/me/`            | Yes           | Current authenticated user      |
| GET/POST     | `/api/notes/`   | Yes           | List / create your notes        |
| GET/PUT/PATCH/DELETE | `/api/notes/<id>/` | Yes        | Retrieve / update / delete a note |

## Example usage

```bash
# Register
curl -X POST http://localhost:8000/api/register/ \
  -H "Content-Type: application/json" \
  -d '{"username": "alice", "email": "a@example.com", "password": "s3cretpass42", "password2": "s3cretpass42"}'

# Get tokens
curl -X POST http://localhost:8000/api/token/ \
  -H "Content-Type: application/json" \
  -d '{"username": "alice", "password": "s3cretpass42"}'

# Call a protected endpoint
curl http://localhost:8000/api/me/ \
  -H "Authorization: Bearer <access token>"

# Logout (blacklist the refresh token so it cannot be reused)
curl -X POST http://localhost:8000/api/token/logout/ \
  -H "Authorization: Bearer <access token>" \
  -H "Content-Type: application/json" \
  -d '{"refresh": "<refresh token>"}'

# Request a password reset email (dev: email is printed to the console)
curl -X POST http://localhost:8000/api/password-reset/ \
  -H "Content-Type: application/json" \
  -d '{"email": "a@example.com"}'

# Confirm the reset (uid + token come from the emailed link)
curl -X POST http://localhost:8000/api/password-reset/confirm/ \
  -H "Content-Type: application/json" \
  -d '{"uid": "<uid>", "token": "<token>", "password": "new-pass-123", "password2": "new-pass-123"}'
```

## Notes

- JWT defaults: access token 30 min, refresh token 7 days, rotation and blacklisting enabled (see `SIMPLE_JWT` in `config/settings.py`).
- All endpoints except registration, token issuance, and password reset require `IsAuthenticated`.
- Logged-out refresh tokens are blacklisted and cannot be refreshed again.
- Password reset emails are sent with Django's one-time token generator; the request response is identical whether or not the email exists.
- Email uses the console backend in development — configure a real SMTP backend before deploying.
- Notes are automatically scoped to their owner.
- Set a real `SECRET_KEY` and `DEBUG = False` before deploying.
