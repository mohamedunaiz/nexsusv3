import { api, setAccessToken } from './api';

export interface Token {
  access_token: string;
  refresh_token: string;
  token_type: string;
}

export interface BackendUser {
  id: string;
  email: string;
  full_name?: string | null;
  role: string;
}

export async function login(email: string, password: string): Promise<Token> {
  // The backend's /auth/login takes `email`/`password` as plain function
  // parameters (no Pydantic body model), so FastAPI binds them as query
  // parameters, not a JSON/form body — see apps/api/app/api/v1/endpoints/auth.py.
  const params = new URLSearchParams({ email, password });
  const token = await api.post<Token>(`/auth/login?${params.toString()}`);
  setAccessToken(token.access_token);
  return token;
}

export async function register(
  email: string,
  password: string,
  fullName?: string
): Promise<BackendUser> {
  return api.post<BackendUser>('/auth/register', {
    email,
    password,
    full_name: fullName,
  });
}

export function logout(): void {
  setAccessToken(null);
}

export async function fetchCurrentUser(): Promise<BackendUser> {
  return api.get<BackendUser>('/users/me');
}
