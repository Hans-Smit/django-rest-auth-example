# Django REST API with JWT Authentication

A minimal Django REST Framework API with JWT-based authentication, user registration, and a per-user `notes` resource.

## Setup

```bash
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
python manage.py migrate
python manage.py runserver
```

## Endpoints

| Method | Path                  | Auth required | Description                     |
|--------|-----------------------|---------------|---------------------------------|
| POST   | `/api/register/`      | No            | Create an account               |
| POST   | `/api/token/`         | No            | Get access + refresh JWT        |
| POST   | `/api/token/refresh/` | No            | Refresh an access token         |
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
```

## Notes

- JWT defaults: access token 30 min, refresh token 7 days (see `SIMPLE_JWT` in `config/settings.py`).
- All endpoints except registration and token issuance require `IsAuthenticated`.
- Notes are automatically scoped to their owner.
- Set a real `SECRET_KEY` and `DEBUG = False` before deploying.
