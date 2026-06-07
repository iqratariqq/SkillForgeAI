import api from './axios.js';

export const tasksApi = {
  // Student — discovery
  getOpen:   (params) => api.get('/tasks', { params }).then(r => r.data),
  getById:   (id)     => api.get(`/tasks/${id}`).then(r => r.data),

  // Company — management
  getMyTasks: ()      => api.get('/company/tasks').then(r => r.data),
  getDrafts:  ()      => api.get('/company/tasks/drafts').then(r => r.data),

  create:  (data)     => api.post('/tasks', data).then(r => r.data),
  update:  (id, data) => api.put(`/tasks/${id}`, data).then(r => r.data),
  publish: (id)       => api.post(`/tasks/${id}/publish`).then(r => r.data),
  delete:  (id)       => api.delete(`/tasks/${id}`).then(r => r.data),
};
