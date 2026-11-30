import React, { createContext, useContext, useState, useEffect, useCallback } from 'react'
import api from '../api/axios'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const stored = localStorage.getItem('erp_user')
    const token = localStorage.getItem('erp_token')
    if (stored && token) {
      try {
        setUser(JSON.parse(stored))
        api.defaults.headers.common['Authorization'] = `Bearer ${token}`
      } catch {
        localStorage.removeItem('erp_user')
        localStorage.removeItem('erp_token')
      }
    }
    setLoading(false)
  }, [])

  const login = useCallback(async (email, password) => {
    const { data } = await api.post('/auth/login', { email, password })
    // Backend sendSuccess spreads user and accessToken at root level
    const userData = data.user
    const token = data.accessToken
    if (!userData || !token) {
      throw new Error('استجابة غير متوقعة من السيرفر')
    }
    localStorage.setItem('erp_user', JSON.stringify(userData))
    localStorage.setItem('erp_token', token)
    api.defaults.headers.common['Authorization'] = `Bearer ${token}`
    setUser(userData)
    return userData
  }, [])

  const logout = useCallback(async () => {
    try { await api.post('/auth/logout') } catch {}
    localStorage.removeItem('erp_user')
    localStorage.removeItem('erp_token')
    delete api.defaults.headers.common['Authorization']
    setUser(null)
  }, [])

  const updateUser = useCallback((updates) => {
    setUser(prev => {
      const updated = { ...prev, ...updates }
      localStorage.setItem('erp_user', JSON.stringify(updated))
      return updated
    })
  }, [])

  const hasRole = useCallback((...roles) => {
    return roles.includes(user?.role)
  }, [user])

  return (
    <AuthContext.Provider value={{ user, loading, login, logout, updateUser, hasRole }}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => useContext(AuthContext)
