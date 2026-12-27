import { authStore, loginAndLoadUser, logout } from '../stores/authStore';

export function useAuth() {
  const state = authStore.useStoreState();
  return {
    ...state,
    isAuthenticated: state.status === 'authenticated',
    login: loginAndLoadUser,
    logout,
  };
}
