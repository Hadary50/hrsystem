import React, { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import toast from 'react-hot-toast'

export default function Login() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState({ email: 'admin@erp.com', password: 'admin123' })
  const [loading, setLoading] = useState(false)
  const [showPass, setShowPass] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const user = await login(form.email, form.password)
      toast.success(`مرحباً ${user.name}!`)
      navigate('/dashboard', { replace: true })
    } catch (err) {
      const msg = err.response?.data?.message || err.message || 'بيانات تسجيل الدخول غير صحيحة'
      setError(msg)
      toast.error(msg)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="erp-auth-card animate-fade-up">
      <div className="erp-auth-logo"><i className="bi bi-building" /></div>
      <h1 className="text-center fw-800 mb-1" style={{ fontSize: 22, fontWeight: 800 }}>تسجيل الدخول</h1>
      <p className="text-center text-muted mb-4" style={{ fontSize: 13 }}>أدخل بيانات حسابك للمتابعة</p>

      {error && (
        <div className="alert alert-danger py-2 text-center" style={{ fontSize: 13 }}>
          <i className="bi bi-exclamation-triangle me-2" />{error}
        </div>
      )}

      <form onSubmit={handleSubmit}>
        <div className="mb-3">
          <label className="form-label">البريد الإلكتروني</label>
          <div className="input-group">
            <span className="input-group-text" style={{ background: 'var(--bg-input)', border: '1px solid var(--border-input)', color: 'var(--text-muted)' }}>
              <i className="bi bi-envelope" />
            </span>
            <input type="email" className="form-control" placeholder="example@company.com"
              value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} required />
          </div>
        </div>

        <div className="mb-4">
          <label className="form-label d-flex justify-content-between">
            <span>كلمة المرور</span>
            <Link to="/forgot-password" style={{ color: 'var(--primary)', fontSize: 12 }}>نسيت كلمة المرور؟</Link>
          </label>
          <div className="input-group">
            <span className="input-group-text" style={{ background: 'var(--bg-input)', border: '1px solid var(--border-input)', color: 'var(--text-muted)' }}>
              <i className="bi bi-lock" />
            </span>
            <input type={showPass ? 'text' : 'password'} className="form-control" placeholder="••••••••"
              value={form.password} onChange={e => setForm(f => ({ ...f, password: e.target.value }))} required />
            <button type="button" className="input-group-text" style={{ background: 'var(--bg-input)', border: '1px solid var(--border-input)', cursor: 'pointer' }}
              onClick={() => setShowPass(s => !s)}>
              <i className={`bi ${showPass ? 'bi-eye-slash' : 'bi-eye'}`} style={{ color: 'var(--text-muted)' }} />
            </button>
          </div>
        </div>

        <button type="submit" className="btn btn-primary w-100 py-2" disabled={loading}>
          {loading ? <><span className="spinner-border spinner-border-sm me-2" />جارٍ التحقق...</> : <><i className="bi bi-box-arrow-in-right me-2" />تسجيل الدخول</>}
        </button>
      </form>

      {/* Quick login hints */}
      <div className="mt-4 p-3 rounded" style={{ background: 'var(--bg)', fontSize: 11 }}>
        <div className="text-muted mb-1 fw-600">بيانات تجريبية (اضغط للتعبئة):</div>
        {[
          { label: 'مدير النظام', email: 'admin@erp.com', pass: 'admin123' },
          { label: 'موارد بشرية', email: 'hr@erp.com', pass: 'hr1234' },
          { label: 'موظف', email: 'emp@erp.com', pass: 'emp1234' },
        ].map(({ label, email, pass }) => (
          <div key={email} className="d-flex justify-content-between align-items-center py-1">
            <span className="text-muted">{label}:</span>
            <button className="btn btn-sm btn-link p-0" style={{ fontSize: 11, color: 'var(--primary)' }}
              onClick={() => { setForm({ email, password: pass }); setError('') }}>
              {email}
            </button>
          </div>
        ))}
      </div>

      <p className="text-center text-muted mt-3 mb-0" style={{ fontSize: 13 }}>
        ليس لديك حساب؟ <Link to="/register" style={{ color: 'var(--primary)', fontWeight: 600 }}>إنشاء حساب</Link>
      </p>
    </div>
  )
}
