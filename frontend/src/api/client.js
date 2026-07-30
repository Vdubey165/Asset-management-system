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
  me: () => request('/auth/me'),
  changePassword: (currentPassword, newPassword) =>
    request('/auth/change-password', { method: 'PUT', body: JSON.stringify({ currentPassword, newPassword }) }),
  forgotPassword: (email) =>
    request('/auth/forgot-password', { method: 'POST', body: JSON.stringify({ email }) }),
  resetPassword: (token, newPassword) =>
    request('/auth/reset-password', { method: 'POST', body: JSON.stringify({ token, newPassword }) })
};

export const dashboardApi = {
  overview: () => request('/dashboard'),
  admin: () => request('/dashboard/admin'),
  assetManager: () => request('/dashboard/asset-manager'),
  employee: () => request('/dashboard/employee')
};

export const catalogApi = {
  departments: () => request('/catalog/departments'),
  addDepartment: (name) => request('/catalog/departments', { method: 'POST', body: JSON.stringify({ name }) }),

  locations: () => request('/catalog/locations'),
  addLocation: (data) => request('/catalog/locations', { method: 'POST', body: JSON.stringify(data) }),

  manufacturers: () => request('/catalog/manufacturers'),
  addManufacturer: (data) => request('/catalog/manufacturers', { method: 'POST', body: JSON.stringify(data) }),

  vendors: () => request('/catalog/vendors'),
  addVendor: (data) => request('/catalog/vendors', { method: 'POST', body: JSON.stringify(data) }),

  categories: () => request('/catalog/categories'),
  addCategory: (data) => request('/catalog/categories', { method: 'POST', body: JSON.stringify(data) }),

  models: () => request('/catalog/models'),
  addModel: (data) => request('/catalog/models', { method: 'POST', body: JSON.stringify(data) })
};

export const assetApi = {
  list: (filters = {}) => {
    const params = new URLSearchParams(filters).toString();
    return request(`/assets${params ? `?${params}` : ''}`);
  },
  mine: () => request('/assets/mine'),
  getById: (id) => request(`/assets/${id}`),
  create: (data) => request('/assets', { method: 'POST', body: JSON.stringify(data) }),
  update: (id, data) => request(`/assets/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  remove: (id) => request(`/assets/${id}`, { method: 'DELETE' })
};

export const assignmentApi = {
  mine: () => request('/assignments/mine'),
  byAsset: (assetId) => request(`/assignments/asset/${assetId}`),
  checkout: (data) => request('/assignments/checkout', { method: 'POST', body: JSON.stringify(data) }),
  checkin: (assignmentId, data) => request(`/assignments/${assignmentId}/checkin`, { method: 'PUT', body: JSON.stringify(data) })
};

export const userApi = {
  list: () => request('/users'),
  create: (data) => request('/users', { method: 'POST', body: JSON.stringify(data) }),
  setStatus: (id, status) => request(`/users/${id}/status`, { method: 'PUT', body: JSON.stringify({ status }) }),
  resetPassword: (id) => request(`/users/${id}/reset-password`, { method: 'PUT' })
};

export const maintenanceApi = {
  list: (status) => request(`/maintenance${status ? `?status=${status}` : ''}`),
  mine: () => request('/maintenance/mine'),
  report: (data) => request('/maintenance', { method: 'POST', body: JSON.stringify(data) }),
  update: (id, data) => request(`/maintenance/${id}`, { method: 'PUT', body: JSON.stringify(data) })
};

export const requestApi = {
  list: (status) => request(`/requests${status ? `?status=${status}` : ''}`),
  mine: () => request('/requests/mine'),
  create: (data) => request('/requests', { method: 'POST', body: JSON.stringify(data) }),
  decide: (id, data) => request(`/requests/${id}/decision`, { method: 'PUT', body: JSON.stringify(data) }),
  fulfill: (id, data) => request(`/requests/${id}/fulfill`, { method: 'PUT', body: JSON.stringify(data) })
};

export const auditLogApi = {
  list: (params = {}) => {
    const qs = new URLSearchParams(params).toString();
    return request(`/audit-logs${qs ? `?${qs}` : ''}`);
  }
};

export const licenseApi = {
  list: () => request('/licenses'),
  mine: () => request('/licenses/mine'),
  getById: (id) => request(`/licenses/${id}`),
  create: (data) => request('/licenses', { method: 'POST', body: JSON.stringify(data) }),
  update: (id, data) => request(`/licenses/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  remove: (id) => request(`/licenses/${id}`, { method: 'DELETE' }),
  assignSeat: (id, userId) => request(`/licenses/${id}/assign`, { method: 'POST', body: JSON.stringify({ userId }) }),
  revokeSeat: (id, assignmentId) => request(`/licenses/${id}/revoke/${assignmentId}`, { method: 'PUT' })
};

export const attachmentApi = {
  listForEntity: (entityType, entityId) => request(`/attachments/${entityType}/${entityId}`),
  add: (data) => request('/attachments', { method: 'POST', body: JSON.stringify(data) }),
  remove: (id) => request(`/attachments/${id}`, { method: 'DELETE' })
};
