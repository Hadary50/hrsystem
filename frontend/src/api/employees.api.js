import api from './axios'
export const employeesAPI = {
  getAll: (p) => api.get('/employees', { params: p }),
  getById: (id) => api.get(`/employees/${id}`),
  getStats: () => api.get('/employees/stats'),
  create: (d) => api.post('/employees', d),
  update: (id, d) => api.put(`/employees/${id}`, d),
  delete: (id) => api.delete(`/employees/${id}`),
  uploadDoc: (id, d) => api.post(`/employees/${id}/documents`, d),
  exportExcel: () => api.get('/employees/export/excel', { responseType: 'blob' }),
  importExcel: (d) => api.post('/employees/import', d),
  getTemplate: () => api.get('/employees/template/excel', { responseType: 'blob' }),
}
export const departmentsAPI = {
  getAll: (p) => api.get('/departments', { params: p }),
  getById: (id) => api.get(`/departments/${id}`),
  getStats: () => api.get('/departments/stats'),
  create: (d) => api.post('/departments', d),
  update: (id, d) => api.put(`/departments/${id}`, d),
  delete: (id) => api.delete(`/departments/${id}`),
}
