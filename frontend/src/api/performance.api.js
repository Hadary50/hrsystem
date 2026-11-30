import api from './axios'

export const performanceAPI = {
  getGoals: (p) => api.get('/performance/goals', { params: p }),
  createGoal: (d) => api.post('/performance/goals', d),
  updateGoalProgress: (id, d) => api.patch(`/performance/goals/${id}`, d),
  
  getEvaluations: (p) => api.get('/performance/evaluations', { params: p }),
  createEvaluation: (d) => api.post('/performance/evaluations', d),
}
