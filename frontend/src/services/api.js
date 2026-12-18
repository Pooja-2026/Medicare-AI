const BASE = '/api';
function getToken() { return localStorage.getItem('mc_token'); }
function authHeaders() {
  const token = getToken();
  return { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) };
}
async function request(method, path, body) {
  const res = await fetch(BASE + path, { method, headers: authHeaders(), body: body ? JSON.stringify(body) : undefined });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Request failed');
  return data;
}
export const api = {
  register: (body) => request('POST', '/register', body),
  login: (body) => request('POST', '/login', body),
  getProfile: () => request('GET', '/profile'),
  updateProfile: (body) => request('PUT', '/profile', body),
  changePassword: (body) => request('POST', '/change-password', body),
  forgotPassword: (body) => request('POST', '/forgot-password', body),
  resetPassword: (body) => request('POST', '/reset-password', body),
  deleteAccount: () => request('DELETE', '/delete-account'),
  sendMessage: (body) => request('POST', '/chat', body),
  getHistory: () => request('GET', '/history'),
  getSession: (id) => request('GET', `/history/${id}`),
  deleteSession: (id) => request('DELETE', `/history/${id}`),
  // Lab Reports
  getLabHistory: () => request('GET', '/lab/history'),
  getLabReport: (id) => request('GET', `/lab/history/${id}`),
  deleteLabReport: (id) => request('DELETE', `/lab/history/${id}`),

  // Medications
  getMeds: () => request('GET', '/medications'),
  addMed: (data) => request('POST', '/medications', data),
  deleteMed: (id) => request('DELETE', `/medications/${id}`),

  // Health Score
  getHealthScore: () => request('GET', '/health-score'),
  logVital: (body) => request('POST', '/vitals', body),
  getVitals: (limit = 30) => request('GET', `/vitals?limit=${limit}`),
  deleteVital: (id) => request('DELETE', `/vitals/${id}`),
  predictVitals: () => request('GET', '/vitals/predict'),
  getTrends: () => request('GET', '/vitals/trends'),
  getAlerts: () => request('GET', '/alerts'),
  markAlertRead: (id) => request('PATCH', `/alerts/${id}/read`),
  getPatientProfile: () => request('GET', '/patient-profile'),
  savePatientProfile: (body) => request('POST', '/patient-profile', body),
  downloadHistory: async (format = 'txt') => {
    const token = getToken();
    const res = await fetch(`${BASE}/download?format=${format}`, { headers: { Authorization: `Bearer ${token}` } });
    if (!res.ok) throw new Error('Download failed');
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    const cd = res.headers.get('Content-Disposition') || '';
    const match = cd.match(/filename="?([^"]+)"?/);
    a.download = match ? match[1] : `medicare_history.${format}`;
    document.body.appendChild(a); a.click(); document.body.removeChild(a);
    URL.revokeObjectURL(url);
  },
  // Health Roadmap
  getCurrentRoadmap: () => request('GET', '/roadmaps/current'),
  completeRoadmapTask: (taskId) => request('PATCH', `/roadmap-tasks/${taskId}/complete`)
};
export function saveToken(token) { localStorage.setItem('mc_token', token); }
export function clearToken() { localStorage.removeItem('mc_token'); }
export function hasToken() { return !!getToken(); }
