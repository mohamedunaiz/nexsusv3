/**
 * The one place that knows how to talk to the FastAPI backend.
 *
 * Every other service (cases.ts, auth.ts, ...) calls through here instead
 * of using `fetch` directly, so base URL, auth headers, and error
 * handling only exist in one place. See PART 4 of the integration brief.
 */

export const API_BASE_URL =
  (import.meta as any).env?.VITE_API_BASE_URL || 'http://localhost:8000/api/v1';

/** Matches app.schemas.common.APIResponse on the backend. */
export interface APIResponse<T> {
  success: boolean;
  data: T | null;
  message: string;
  errors: string[];
}

export class ApiError extends Error {
  status: number;
  errors: string[];

  constructor(message: string, status: number, errors: string[] = []) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.errors = errors;
  }
}

const TOKEN_STORAGE_KEY = 'nexsus.accessToken';

export function getAccessToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function setAccessToken(token: string | null): void {
  try {
    if (token) localStorage.setItem(TOKEN_STORAGE_KEY, token);
    else localStorage.removeItem(TOKEN_STORAGE_KEY);
  } catch {
    // localStorage unavailable (private browsing, etc.) — auth just won't persist across reloads.
  }
}

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE';
  body?: unknown;
  /** For multipart/form-data uploads (evidence files) — skips JSON.stringify and Content-Type. */
  formData?: FormData;
  signal?: AbortSignal;
}

/**
 * Makes one request, unwraps the backend's {success, data, message, errors}
 * envelope, and throws ApiError on failure (both transport failures and
 * `success: false` responses) so callers can use a single try/catch.
 */
export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { method = 'GET', body, formData, signal } = options;

  const headers: Record<string, string> = {};
  const token = getAccessToken();
  if (token) headers['Authorization'] = `Bearer ${token}`;
  if (!formData) headers['Content-Type'] = 'application/json';

  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method,
      headers,
      body: formData ?? (body !== undefined ? JSON.stringify(body) : undefined),
      signal,
    });
  } catch (networkErr) {
    throw new ApiError(
      `Could not reach the backend at ${API_BASE_URL}. Is it running?`,
      0,
      [(networkErr as Error).message]
    );
  }

  if (response.status === 204) {
    return undefined as T;
  }

  let payload: APIResponse<T> | null = null;
  try {
    payload = await response.json();
  } catch {
    // Non-JSON error body (e.g. a raw 500 HTML page) — fall through to the status-based error below.
  }

  if (!response.ok || (payload && payload.success === false)) {
    const message = payload?.message || `Request failed with status ${response.status}`;
    throw new ApiError(message, response.status, payload?.errors ?? []);
  }

  return (payload?.data ?? (payload as unknown)) as T;
}

export const api = {
  get: <T>(path: string, signal?: AbortSignal) => apiRequest<T>(path, { method: 'GET', signal }),
  post: <T>(path: string, body?: unknown, signal?: AbortSignal) =>
    apiRequest<T>(path, { method: 'POST', body, signal }),
  patch: <T>(path: string, body?: unknown, signal?: AbortSignal) =>
    apiRequest<T>(path, { method: 'PATCH', body, signal }),
  delete: <T>(path: string, signal?: AbortSignal) =>
    apiRequest<T>(path, { method: 'DELETE', signal }),
  upload: <T>(path: string, formData: FormData, signal?: AbortSignal) =>
    apiRequest<T>(path, { method: 'POST', formData, signal }),
};
