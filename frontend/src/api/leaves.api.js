import api from './axios'

export const leavesAPI = {
  getAll: (p) => api.get('/leaves', { params: p }),
  requestLeave: (d) => api.post('/leaves/request', d),
  updateStatus: (id, d) => api.patch(`/leaves/${id}/status`, d),
}
