import api from './axios.js';

export const passportApi = {
  getByNanoid:     (nanoid)     => api.get(`/passport/${nanoid}`).then(r => r.data),
  getMy:           ()           => api.get('/passport/my').then(r => r.data),
  toggleVisibility:(nanoid, v)  => api.patch(`/passport/${nanoid}/visibility`, { visibility: v }).then(r => r.data),
};
