import React from 'react'
import { Outlet } from 'react-router-dom'
import { useTheme } from '../context/ThemeContext'
import { useLang } from '../context/LangContext'

export default function AuthLayout() {
  const { theme, toggleTheme } = useTheme()
  const { lang, toggleLang } = useLang()
  return (
    <div className="erp-auth-wrapper">
      <div style={{ position: 'absolute', top: 20, right: 20, display: 'flex', gap: 8 }}>
        <button className="btn btn-sm btn-light bg-white bg-opacity-25 text-white border-0" onClick={toggleTheme}>
          <i className={`bi ${theme === 'dark' ? 'bi-sun-fill' : 'bi-moon-fill'}`} />
        </button>
        <button className="btn btn-sm btn-light bg-white bg-opacity-25 text-white border-0 fw-bold" onClick={toggleLang} style={{ fontSize: 12 }}>
          {lang === 'ar' ? 'EN' : 'ع'}
        </button>
      </div>
      <Outlet />
    </div>
  )
}
