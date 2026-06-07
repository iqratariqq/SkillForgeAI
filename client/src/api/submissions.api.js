import api from './axios.js';

export const submissionsApi = {
  submit:       (data)   => api.post('/submissions', data).then(r => r.data),
  getLeaderboard:(taskId) => api.get(`/submissions/task/${taskId}/leaderboard`).then(r => r.data),
  getStats:     (taskId)  => api.get(`/submissions/task/${taskId}/stats`).then(r => r.data),
  getAll:       (taskId, params) => api.get(`/submissions/task/${taskId}`, { params }).then(r => r.data),
};
