import api from './axios'
export const attendanceAPI = {
  getAll: (p) => api.get('/attendance', { params: p }),
  getByEmployee: (id, p) => api.get(`/attendance/employee/${id}`, { params: p }),
  getStats: (p) => api.get('/attendance/stats', { params: p }),
  checkIn: (d) => api.post('/attendance/checkin', d),
  checkOut: (d) => api.post('/attendance/checkout', d),
  record: (d) => api.post('/attendance/record', d),
  importExcel: (d) => api.post('/attendance/import', d),
  importMdb: (d) => api.post('/attendance/import-mdb', d),
  exportExcel: (p) => api.get('/attendance/export/excel', { params: p, responseType: 'blob' }),
  getTemplate: () => api.get('/attendance/template/excel', { responseType: 'blob' }),
}
export const dashboardAPI = {
  getSummary: () => api.get('/dashboard/summary'),
  getKPIs: () => api.get('/dashboard/kpis'),
}
