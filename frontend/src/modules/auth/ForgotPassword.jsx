import React, { useState } from 'react'
import { Link } from 'react-router-dom'
import api from '../../api/axios'
import toast from 'react-hot-toast'

export default function ForgotPassword() {
  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(false)
  const [sent, setSent] = useState(false)
  const [resetUrl, setResetUrl] = useState('')

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    try {
      const { data } = await api.post('/auth/forgot-password', { email })
      setSent(true)
      if (data.data?.resetUrl) setResetUrl(data.data.resetUrl)
      toast.success('تم إرسال رابط إعادة التعيين')
    } catch (err) {
      toast.error(err.response?.data?.message || 'فشل إرسال البريد')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="erp-auth-card animate-fade-up">
      <div className="erp-auth-logo"><i className="bi bi-key" /></div>
      <h1 className="text-center fw-800 mb-1" style={{ fontSize: 22, fontWeight: 800 }}>نسيت كلمة المرور؟</h1>
      <p className="text-center text-muted mb-4" style={{ fontSize: 13 }}>أدخل بريدك الإلكتروني وسنرسل لك رابط إعادة التعيين</p>

      {sent ? (
        <div className="text-center">
          <div className="mb-3" style={{ fontSize: 48 }}>✅</div>
          <p style={{ color: 'var(--secondary)', fontWeight: 600 }}>تم الإرسال بنجاح!</p>
          {resetUrl && <div className="alert alert-info" style={{ fontSize: 12, wordBreak: 'break-all' }}>رابط التطوير: <a href={resetUrl}>{resetUrl}</a></div>}
          <Link to="/login" className="btn btn-primary w-100 mt-2">العودة لتسجيل الدخول</Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit}>
          <div className="mb-4">
            <label className="form-label">البريد الإلكتروني</label>
            <div className="input-group">
              <span className="input-group-text" style={{ background: 'var(--bg-input)', border: '1px solid var(--border-input)', color: 'var(--text-muted)' }}>
                <i className="bi bi-envelope" />
              </span>
              <input type="email" className="form-control" placeholder="example@company.com" value={email} onChange={e => setEmail(e.target.value)} required />
            </div>
          </div>
          <button type="submit" className="btn btn-primary w-100 py-2" disabled={loading}>
            {loading ? <><span className="spinner-border spinner-border-sm me-2" />جارٍ الإرسال...</> : <><i className="bi bi-send me-2" />إرسال رابط الاستعادة</>}
          </button>
        </form>
      )}
      <p className="text-center text-muted mt-3 mb-0" style={{ fontSize: 13 }}>
        <Link to="/login" style={{ color: 'var(--primary)' }}><i className="bi bi-arrow-right me-1" />العودة لتسجيل الدخول</Link>
      </p>
    </div>
  )
}
