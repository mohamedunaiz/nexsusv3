import { createStore } from './createStore';
import * as authService from '../services/auth';
import { getAccessToken } from '../services/api';
import type { BackendUser } from '../services/auth';

interface AuthState {
  user: BackendUser | null;
  status: 'idle' | 'loading' | 'authenticated' | 'unauthenticated' | 'error';
  error: string | null;
}

const store = createStore<AuthState>({
  user: null,
  status: getAccessToken() ? 'loading' : 'unauthenticated',
  error: null,
});

export const authStore = store;

export async function initAuth(): Promise<void> {
  if (!getAccessToken()) {
    store.setState({ user: null, status: 'unauthenticated', error: null });
    return;
  }
  try {
    const user = await authService.fetchCurrentUser();
    store.setState({ user, status: 'authenticated', error: null });
  } catch {
    authService.logout();
    store.setState({ user: null, status: 'unauthenticated', error: null });
  }
}

export async function loginAndLoadUser(email: string, password: string): Promise<void> {
  store.setState((s) => ({ ...s, status: 'loading', error: null }));
  try {
    await authService.login(email, password);
    const user = await authService.fetchCurrentUser();
    store.setState({ user, status: 'authenticated', error: null });
  } catch (err) {
    store.setState({ user: null, status: 'error', error: (err as Error).message });
    throw err;
  }
}

export function logout(): void {
  authService.logout();
  store.setState({ user: null, status: 'unauthenticated', error: null });
}
