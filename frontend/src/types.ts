/** An authenticated user as returned by ``GET /api/me/`` and registration. */
export interface AuthUser {
  id: number;
  username: string;
  email: string;
  first_name: string;
  last_name: string;
}

/** JWT pair issued by ``POST /api/token/`` and stored in localStorage. */
export interface Tokens {
  access: string;
  refresh: string;
}

/** A note as serialized by the ``/api/notes/`` endpoints. */
export interface Note {
  id: number;
  owner: string;
  title: string;
  body: string;
  created_at: string;
  updated_at: string;
}

/** Fields required by ``POST /api/register/``; ``password2`` must match ``password``. */
export interface RegisterPayload {
  username: string;
  email: string;
  password: string;
  password2: string;
}
