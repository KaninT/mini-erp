export const AUTH_SESSION_KEY = 'mini-erp-app-session-v1'

export function getStoredSessionToken() {
  return window.localStorage.getItem(AUTH_SESSION_KEY)
}

export function storeSessionToken(token) {
  window.localStorage.setItem(AUTH_SESSION_KEY, token)
}

export function clearStoredSessionToken() {
  window.localStorage.removeItem(AUTH_SESSION_KEY)
}
