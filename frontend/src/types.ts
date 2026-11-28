export interface AuthUser {
  id: number;
  username: string;
  email: string;
  first_name: string;
  last_name: string;
}

export interface Tokens {
  access: string;
  refresh: string;
}

export interface Note {
  id: number;
  owner: string;
  title: string;
  body: string;
  created_at: string;
  updated_at: string;
}

export interface RegisterPayload {
  username: string;
  email: string;
  password: string;
  password2: string;
}
