import React, { useState } from 'react'
import { Outlet, NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useTheme } from '../context/ThemeContext'
import { useLang } from '../context/LangContext'

const navItems = [
  {
    section: 'الرئيسية', items: [
      { to: '/dashboard', icon: 'bi-grid-fill', label: 'لوحة التحكم' },
    ]
  },
  {
    section: 'الموارد البشرية', items: [
      { to: '/employees', icon: 'bi-people-fill', label: 'الموظفون' },
      { to: '/departments', icon: 'bi-diagram-3-fill', label: 'الأقسام' },
      { to: '/shifts', icon: 'bi-clock-history', label: 'الشيفتات' },
      { to: '/attendance', icon: 'bi-clock-fill', label: 'الحضور والغياب' },
      { to: '/leaves', icon: 'bi-calendar-range', label: 'إدارة الإجازات' },
      { to: '/payroll', icon: 'bi-cash-coin', label: 'مسير الرواتب' },
      { to: '/reports', icon: 'bi-file-earmark-pdf-fill', label: 'التقارير (PDF)' },
    ]
  },
  {
    section: 'التوظيف والأداء', items: [
      { to: '/recruitment', icon: 'bi-briefcase-fill', label: 'التوظيف' },
      { to: '/performance', icon: 'bi-graph-up-arrow', label: 'تقييم الأداء' },
    ]
  },
]

export default function MainLayout() {
  const { user, logout } = useAuth()
  const { theme, toggleTheme } = useTheme()
  const { lang, toggleLang } = useLang()
  const [collapsed, setCollapsed] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const [showUserMenu, setShowUserMenu] = useState(false)
  const navigate = useNavigate()

  const handleLogout = async () => {
    await logout()
    navigate('/login')
  }

  return (
    <div className="erp-wrapper">
      {/* Sidebar Overlay (mobile) */}
      {mobileOpen && <div className="position-fixed bg-dark bg-opacity-50" style={{ top: 0, left: 0, right: 0, bottom: 0, zIndex: 1039 }} onClick={() => setMobileOpen(false)} />}

      {/* Sidebar */}
      <aside className={`erp-sidebar ${collapsed ? 'collapsed' : ''} ${mobileOpen ? 'mobile-open' : ''}`}>
        {/* Logo */}
        <div className="erp-sidebar-logo">
          <img src="/logo.jpg" alt="JK FACILITIES HR" style={{ width: 36, height: 36, borderRadius: 8, objectFit: 'cover' }} />
          {!collapsed && <span className="logo-text">JK FACILITIES HR</span>}
        </div>

        {/* Nav */}
        <nav className="erp-nav">
          {navItems.map(({ section, items }) => (
            <div key={section}>
              {!collapsed && <div className="erp-nav-section">{section}</div>}
              {items.map(({ to, icon, label }) => (
                <NavLink key={to} to={to} className={({ isActive }) => `erp-nav-item ${isActive ? 'active' : ''}`} onClick={() => setMobileOpen(false)}>
                  <i className={`bi ${icon}`} />
                  {!collapsed && <span>{label}</span>}
                </NavLink>
              ))}
            </div>
          ))}
        </nav>

        {/* User at bottom */}
        <div className="p-3 border-top" style={{ borderColor: 'rgba(255,255,255,.06)', marginTop: 'auto' }}>
          <div className="d-flex align-items-center gap-2">
            <div className="erp-avatar-placeholder" style={{ width: 32, height: 32, fontSize: 12 }}>
              {user?.name?.charAt(0)}
            </div>
            {!collapsed && (
              <div className="overflow-hidden">
                <div style={{ color: '#fff', fontSize: 13, fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{user?.name}</div>
                <div style={{ color: '#94a3b8', fontSize: 11 }}>{user?.role}</div>
              </div>
            )}
          </div>
        </div>
      </aside>

      {/* Main */}
      <div className={`erp-main ${collapsed ? 'sidebar-collapsed' : ''}`}>
        {/* Navbar */}
        <header className="erp-navbar">
          <button className="btn btn-sm btn-outline-secondary border-0" onClick={() => { setCollapsed(c => !c); setMobileOpen(o => !o) }}>
            <i className="bi bi-list fs-5" />
          </button>

          <div className="flex-grow-1" />

          {/* Theme toggle */}
          <button className="btn btn-sm btn-outline-secondary border-0" onClick={toggleTheme} title="تغيير المظهر">
            <i className={`bi ${theme === 'dark' ? 'bi-sun-fill' : 'bi-moon-fill'}`} />
          </button>

          {/* Language toggle */}
          <button className="btn btn-sm btn-outline-secondary border-0 fw-bold" onClick={toggleLang} style={{ fontSize: 12 }}>
            {lang === 'ar' ? 'EN' : 'ع'}
          </button>

          {/* User menu - pure React, no Bootstrap JS */}
          <div style={{ position: 'relative' }}>
            <button
              className="btn btn-sm d-flex align-items-center gap-2"
              onClick={() => setShowUserMenu(v => !v)}
            >
              <div className="erp-avatar-placeholder" style={{ width: 32, height: 32, fontSize: 12 }}>{user?.name?.charAt(0)}</div>
              <span className="d-none d-md-block" style={{ fontSize: 14, fontWeight: 600 }}>{user?.name}</span>
              <i className="bi bi-chevron-down" style={{ fontSize: 10 }} />
            </button>
            {showUserMenu && (
              <>
                <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, zIndex: 999 }} onClick={() => setShowUserMenu(false)} />
                <div style={{
                  position: 'absolute',
                  top: '100%',
                  left: lang === 'ar' ? 0 : 'auto',
                  right: lang === 'ar' ? 'auto' : 0,
                  marginTop: 8,
                  background: 'var(--bg-card)',
                  border: '1px solid var(--border)',
                  borderRadius: 8,
                  boxShadow: '0 10px 40px rgba(0,0,0,.15)',
                  minWidth: 200,
                  zIndex: 1000,
                  overflow: 'hidden',
                }}>
                  <div style={{ padding: '12px 16px', borderBottom: '1px solid var(--border)' }}>
                    <div style={{ fontWeight: 700, fontSize: 14 }}>{user?.name}</div>
                    <div style={{ color: 'var(--text-muted)', fontSize: 12 }}>{user?.email}</div>
                  </div>
                  <button
                    className="btn btn-sm w-100 text-danger d-flex align-items-center gap-2"
                    style={{ padding: '10px 16px', borderRadius: 0, justifyContent: 'flex-start' }}
                    onClick={() => { setShowUserMenu(false); handleLogout(); }}
                  >
                    <i className="bi bi-box-arrow-right" />
                    تسجيل الخروج
                  </button>
                </div>
              </>
            )}
          </div>
        </header>

        {/* Page Content */}
        <main className="erp-page-content">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
