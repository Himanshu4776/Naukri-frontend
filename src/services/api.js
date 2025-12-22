import { API_BASE_URL } from '../config.js';
import { clearToken, getToken } from '../utils/auth.js';

async function request(path, { method = 'GET', body, headers = {}, auth = false } = {}) {
  const config = {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...headers
    }
  };

  if (body) {
    config.body = JSON.stringify(body);
  }

  if (auth) {
    const token = getToken();
    if (!token) {
      throw new Error('Not authenticated');
    }
    config.headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE_URL}${path}`, config);

  if (response.status === 401) {
    clearToken();
    throw new Error('Unauthorized');
  }

  const data = await response.json().catch(() => ({}));
  return { ok: response.ok, status: response.status, data };
}

export function login(credentials) {
  return request('/api/auth/login', { method: 'POST', body: credentials });
}

export function registerUser(payload) {
  return request('/api/auth/register', { method: 'POST', body: payload });
}

export function me() {
  return request('/api/auth/me', { auth: true });
}

export default request;

