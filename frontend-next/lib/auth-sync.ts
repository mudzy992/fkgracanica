export const AUTH_STATUS_EVENT = 'fk:auth-status';
export const AUTH_LOGOUT_STORAGE_KEY = 'fk_auth_logout_at';

export function emitAuthStatus(status: 401 | 403) {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent(AUTH_STATUS_EVENT, { detail: { status } }));
}

export function broadcastLogoutAcrossTabs() {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(AUTH_LOGOUT_STORAGE_KEY, String(Date.now()));
  } catch {
    // Ignore storage quota/private mode errors.
  }
}
