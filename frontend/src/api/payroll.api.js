import api from './axios'

export const payrollAPI = {
  getAll: (p) => api.get('/payroll', { params: p }),
  generate: (d) => api.post('/payroll/generate', d),
  updateStatus: (id, d) => api.patch(`/payroll/${id}/status`, d),
  update: (id, d) => api.put(`/payroll/${id}`, d),
  delete: (id) => api.delete(`/payroll/${id}`),
}
