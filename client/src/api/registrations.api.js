import api from './axios.js';

export const registrationsApi = {
  register:   (taskId) => api.post('/registrations', { taskId }).then(r => r.data),
  getMy:      ()       => api.get('/registrations/my').then(r => r.data),
};
