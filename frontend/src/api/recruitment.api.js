import api from './axios'

export const recruitmentAPI = {
  getJobs: (p) => api.get('/recruitment/jobs', { params: p }),
  createJob: (d) => api.post('/recruitment/jobs', d),
  updateJobStatus: (id, d) => api.patch(`/recruitment/jobs/${id}/status`, d),
  
  getApplicants: (p) => api.get('/recruitment/applicants', { params: p }),
  apply: (d) => api.post('/recruitment/apply', d),
  updateApplicantStatus: (id, d) => api.patch(`/recruitment/applicants/${id}`, d),
}
