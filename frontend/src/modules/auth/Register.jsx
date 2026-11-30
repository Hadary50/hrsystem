import React, { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import api from '../../api/axios'
import toast from 'react-hot-toast'

export default function Register() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState({ name: '', email: '', password: '', confirmPassword: '' })
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (form.password !== form.confirmPassword) return toast.error('كلمات المرور غير متطابقة')
    setLoading(true)
    try {
      await api.post('/auth/register', { name: form.name, email: form.email, password: form.password })
      await login(form.email, form.password)
      toast.success('تم إنشاء حسابك بنجاح!')
      navigate('/dashboard')
    } catch (err) {
      toast.error(err.response?.data?.message || 'فشل إنشاء الحساب')
    } finally {
      setLoading(false)
    }
  }

  const set = (k) => (e) => setForm(f => ({ ...f, [k]: e.target.value }))

  return (
    <div className="erp-auth-card animate-fade-up">
      <div className="erp-auth-logo"><i className="bi bi-person-plus" /></div>
      <h1 className="text-center fw-800 mb-1" style={{ fontSize: 22, fontWeight: 800 }}>إنشاء حساب جديد</h1>
      <p className="text-center text-muted mb-4" style={{ fontSize: 13 }}>أدخل بياناتك لإنشاء حساب</p>

      <form onSubmit={handleSubmit}>
        {[
          { key: 'name', label: 'الاسم الكامل', type: 'text', icon: 'bi-person', placeholder: 'أحمد محمد' },
          { key: 'email', label: 'البريد الإلكتروني', type: 'email', icon: 'bi-envelope', placeholder: 'example@company.com' },
          { key: 'password', label: 'كلمة المرور', type: 'password', icon: 'bi-lock', placeholder: '6 أحرف على الأقل' },
          { key: 'confirmPassword', label: 'تأكيد كلمة المرور', type: 'password', icon: 'bi-lock-fill', placeholder: '••••••••' },
        ].map(({ key, label, type, icon, placeholder }) => (
          <div className="mb-3" key={key}>
            <label className="form-label">{label}</label>
            <div className="input-group">
              <span className="input-group-text" style={{ background: 'var(--bg-input)', border: '1px solid var(--border-input)', color: 'var(--text-muted)' }}>
                <i className={`bi ${icon}`} />
              </span>
              <input type={type} className="form-control" placeholder={placeholder} value={form[key]} onChange={set(key)} required />
            </div>
          </div>
        ))}
        <button type="submit" className="btn btn-primary w-100 py-2 mt-1" disabled={loading}>
          {loading ? <><span className="spinner-border spinner-border-sm me-2" />جارٍ الإنشاء...</> : <><i className="bi bi-person-check me-2" />إنشاء الحساب</>}
        </button>
      </form>
      <p className="text-center text-muted mt-3 mb-0" style={{ fontSize: 13 }}>
        لديك حساب بالفعل؟ <Link to="/login" style={{ color: 'var(--primary)', fontWeight: 600 }}>تسجيل الدخول</Link>
      </p>
    </div>
  )
}
