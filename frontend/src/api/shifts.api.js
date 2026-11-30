import api from './axios'

export const shiftsAPI = {
  getAll: (p) => api.get('/shifts', { params: p }),
  create: (d) => api.post('/shifts', d),
  update: (id, d) => api.put(`/shifts/${id}`, d),
  delete: (id) => api.delete(`/shifts/${id}`),
}
