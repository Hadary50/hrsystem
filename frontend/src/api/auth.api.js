import api from './axios'
export const authAPI = {
  login: (d) => api.post('/auth/login', d),
  register: (d) => api.post('/auth/register', d),
  logout: () => api.post('/auth/logout'),
  forgotPassword: (d) => api.post('/auth/forgot-password', d),
  resetPassword: (d) => api.post('/auth/reset-password', d),
  changePassword: (d) => api.patch('/auth/change-password', d),
  getProfile: () => api.get('/auth/profile'),
  updateProfile: (d) => api.patch('/auth/profile', d),
  getUsers: () => api.get('/auth/users'),
  updateUserRole: (id, d) => api.patch(`/auth/users/${id}/role`, d),
  toggleStatus: (id) => api.patch(`/auth/users/${id}/toggle-status`),
}
