import api from './axios'

export const reportsAPI = {
  employees: () => api.get('/reports/employees'),
  attendance: (params) => api.get('/reports/attendance', { params }),
  payroll: () => api.get('/reports/payroll'),
  leaves: () => api.get('/reports/leaves'),
  turnover: () => api.get('/reports/turnover'),
}
