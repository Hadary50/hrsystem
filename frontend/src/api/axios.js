import axios from 'axios'
import toast from 'react-hot-toast'

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || (import.meta.env.PROD ? 'https://hrsystem-kappa.vercel.app/api' : '/api'),
  withCredentials: true,
  timeout: 30000,
})

api.interceptors.request.use(config => {
  const token = localStorage.getItem('erp_token')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

let isRefreshing = false
let queue = []

api.interceptors.response.use(
  res => res,
  async err => {
    const original = err.config
    if (err.response?.status === 401 && !original._retry) {
      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          queue.push({ resolve, reject })
        }).then(token => {
          original.headers.Authorization = `Bearer ${token}`
          return api(original)
        })
      }
      original._retry = true
      isRefreshing = true
      try {
        const { data } = await axios.post('/api/auth/refresh-token', {}, { withCredentials: true })
        const { accessToken } = data
        localStorage.setItem('erp_token', accessToken)
        api.defaults.headers.common['Authorization'] = `Bearer ${accessToken}`
        queue.forEach(p => p.resolve(accessToken))
        queue = []
        return api(original)
      } catch {
        queue.forEach(p => p.reject())
        queue = []
        localStorage.removeItem('erp_token')
        localStorage.removeItem('erp_user')
        window.location.href = '/login'
      } finally {
        isRefreshing = false
      }
    }
    const msg = err.response?.data?.message || 'حدث خطأ غير متوقع'
    if (err.response?.status !== 401) toast.error(msg)
    return Promise.reject(err)
  }
)

export default api
