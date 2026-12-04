import api from './axios'

export const reportsAPI = {
  employees: () => api.get('/reports/employees'),
  attendance: () => api.get('/reports/attendance'),
  payroll: () => api.get('/reports/payroll'),
  leaves: () => api.get('/reports/leaves'),
  turnover: () => api.get('/reports/turnover'),
}
