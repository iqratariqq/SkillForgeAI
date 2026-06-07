import api from './axios.js';

export const profileApi = {
  getCompany:    ()     => api.get('/profile/company').then(r => r.data),
  updateCompany: (data) => api.put('/profile/company', data).then(r => r.data),
  getStudent:    ()     => api.get('/profile/student').then(r => r.data),
  updateStudent: (data) => api.put('/profile/student', data).then(r => r.data),
};
