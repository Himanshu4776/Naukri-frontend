// Deprecated: Clerk now manages authentication and session tokens.
// This module is kept to avoid breaking imports; do not store tokens manually.
export function getToken() {
  return null;
}

export function setToken() {
  return undefined;
}

export function clearToken() {
  return undefined;
}

export function isAuthenticated() {
  return false;
}

