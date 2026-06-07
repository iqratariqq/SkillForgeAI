import api from './axios.js';

export const adminApi = {
  getStats:      ()           => api.get('/admin/stats').then(r => r.data),
  getCompanies:  (params)     => api.get('/admin/companies', { params }).then(r => r.data),
  approve:       (id)         => api.patch(`/admin/companies/${id}/approve`).then(r => r.data),
  reject:        (id, reason) => api.patch(`/admin/companies/${id}/reject`, { reason }).then(r => r.data),
};
