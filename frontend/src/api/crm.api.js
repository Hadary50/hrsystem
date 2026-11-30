import api from './axios'

export const crmAPI = {
  getCustomers: (p) => api.get('/crm/customers', { params: p }),
  createCustomer: (d) => api.post('/crm/customers', d),
  
  getLeads: (p) => api.get('/crm/leads', { params: p }),
  createLead: (d) => api.post('/crm/leads', d),
  updateLeadStatus: (id, d) => api.patch(`/crm/leads/${id}/status`, d),
}
