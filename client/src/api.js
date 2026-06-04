const API = '/api';

function getToken() {
  return localStorage.getItem('token');
}

async function request(path, options = {}) {
  const headers = { 'Content-Type': 'application/json', ...options.headers };
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(`${API}${path}`, { ...options, headers });
  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    const error = new Error(data.message || 'Request failed');
    error.status = res.status;
    throw error;
  }
  return data;
}

export const api = {
  // Auth
  register: (body) => request('/auth/register', { method: 'POST', body: JSON.stringify(body) }),
  login: (body) => request('/auth/login', { method: 'POST', body: JSON.stringify(body) }),
  logout: () => request('/auth/logout', { method: 'POST' }),
  me: () => request('/auth/me'),
  updateProfile: (body) => request('/auth/profile', { method: 'PUT', body: JSON.stringify(body) }),
  changePassword: (body) => request('/auth/change-password', { method: 'POST', body: JSON.stringify(body) }),
  forgotPassword: (body) => request('/auth/forgot-password', { method: 'POST', body: JSON.stringify(body) }),
  resetPassword: (body) => request('/auth/reset-password', { method: 'POST', body: JSON.stringify(body) }),
  getUsers: (params = '') => request(`/auth/users${params ? `?${params}` : ''}`),
  updateUser: (id, body) => request(`/auth/users/${id}`, { method: 'PATCH', body: JSON.stringify(body) }),
  adminCreateUser: (body) => request('/auth/admin/create-user', { method: 'POST', body: JSON.stringify(body) }),
  getInspectors: () => request('/auth/inspectors'),

  // Companies
  getCompanies: (params = '') => request(`/companies${params ? `?${params}` : ''}`),
  getCompany: (id) => request(`/companies/${id}`),
  createCompany: (body) => request('/companies', { method: 'POST', body: JSON.stringify(body) }),
  updateCompany: (id, body) => request(`/companies/${id}`, { method: 'PUT', body: JSON.stringify(body) }),
  notifyPolice: (id) => request(`/companies/${id}/notify-police`, { method: 'POST' }),

  // Extinguishers
  getExtinguishers: (params = '') => request(`/extinguishers${params ? `?${params}` : ''}`),
  getExtinguisher: (id) => request(`/extinguishers/${id}`),
  createExtinguisher: (body) => request('/extinguishers', { method: 'POST', body: JSON.stringify(body) }),
  updateExtinguisher: (id, body) => request(`/extinguishers/${id}`, { method: 'PUT', body: JSON.stringify(body) }),
  deleteExtinguisher: (id) => request(`/extinguishers/${id}`, { method: 'DELETE' }),

  // Inspections
  getInspections: (params = '') => request(`/inspections${params ? `?${params}` : ''}`),
  getInspection: (id) => request(`/inspections/${id}`),
  createInspection: (body) => request('/inspections', { method: 'POST', body: JSON.stringify(body) }),
  updateInspection: (id, body) => request(`/inspections/${id}`, { method: 'PATCH', body: JSON.stringify(body) }),
  deleteInspection: (id) => request(`/inspections/${id}`, { method: 'DELETE' }),

  // Maintenance
  getMaintenanceLogs: (params = '') => request(`/maintenance${params ? `?${params}` : ''}`),
  getMaintenanceLog: (id) => request(`/maintenance/${id}`),
  createMaintenanceLog: (body) => request('/maintenance', { method: 'POST', body: JSON.stringify(body) }),
  updateMaintenanceLog: (id, body) => request(`/maintenance/${id}`, { method: 'PATCH', body: JSON.stringify(body) }),
  deleteMaintenanceLog: (id) => request(`/maintenance/${id}`, { method: 'DELETE' }),

  // Notifications
  getNotifications: (seen) =>
    request(`/notifications${seen !== undefined ? `?seen=${seen}` : ''}`),
  markSeen: (id) => request(`/notifications/${id}/seen`, { method: 'PATCH' }),
  markAllSeen: () => request('/notifications/seen-all', { method: 'PATCH' }),
  notificationStats: () => request('/notifications/stats'),
  runExpiryCheck: () => request('/admin/run-expiry-check', { method: 'POST' }),

  getReportPreview: (period = 'daily') => request(`/reports/preview?period=${period}`),
};

/** Download PDF or CSV report as a file (binary response) */
export async function downloadReport(format, period = 'daily') {
  const token = getToken();
  const res = await fetch(`/api/reports/export?format=${format}&period=${period}`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
  
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.message || 'Report download failed');
  }
  
  const blob = await res.blob();
  
  // Verify we got the expected content type
  const contentType = res.headers.get('Content-Type');
  if (format === 'pdf' && !contentType.includes('application/pdf')) {
    throw new Error('Invalid PDF format received');
  }
  if (format === 'csv' && !contentType.includes('text/csv')) {
    throw new Error('Invalid CSV format received');
  }
  
  const disposition = res.headers.get('Content-Disposition') || '';
  const match = disposition.match(/filename="([^"]+)"/);
  const filename = match ? match[1] : `twz-fire-report.${format}`;
  
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
