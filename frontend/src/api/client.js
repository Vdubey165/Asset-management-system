const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

async function request(path, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    credentials: 'include', // send/receive the session cookie
    headers: { 'Content-Type': 'application/json' },
    ...options
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const message = data?.message || data?.errors?.[0]?.msg || 'Something went wrong.';
    throw new Error(message);
  }
  return data;
}

export const authApi = {
  login: (identifier, password) =>
    request('/auth/login', { method: 'POST', body: JSON.stringify({ identifier, password }) }),
  logout: () => request('/auth/logout', { method: 'POST' }),
  me: () => request('/auth/me')
};

export const dashboardApi = {
  overview: () => request('/dashboard'),
  admin: () => request('/dashboard/admin'),
  assetManager: () => request('/dashboard/asset-manager'),
  employee: () => request('/dashboard/employee')
};
