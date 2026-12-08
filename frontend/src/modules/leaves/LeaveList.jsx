import React, { useState, useEffect } from 'react'
import { leavesAPI } from '../../api/leaves.api'
import toast from 'react-hot-toast'
import { useAuth } from '../../context/AuthContext'

export default function LeaveList() {
  const { hasRole } = useAuth()
  const isManager = hasRole('super_admin', 'admin', 'hr', 'manager')
  const [leaves, setLeaves] = useState([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [form, setForm] = useState({ type: 'annual', startDate: '', endDate: '', reason: '' })
  const [submitting, setSubmitting] = useState(false)

  const [employees, setEmployees] = useState([])

  const fetchData = async () => {
    setLoading(true)
    try {
      const { data } = await leavesAPI.getAll({ limit: 50 })
      setLeaves(data.data || [])
      
      // Fetch employees for dropdown if manager
      if (isManager) {
        const empRes = await import('../../api/employees.api').then(m => m.employeesAPI.getAll({ limit: 1000 }))
        setEmployees(empRes.data.data || [])
      }
    } catch {
      toast.error('فشل جلب البيانات')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { fetchData() }, [])

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (isManager && !form.employee) {
      return toast.error('يجب اختيار الموظف')
    }
    setSubmitting(true)
    try {
      await leavesAPI.requestLeave(form)
      toast.success('تم تقديم الطلب بنجاح')
      setForm({ type: 'annual', startDate: '', endDate: '', reason: '', employee: '' })
      setShowModal(false)
      fetchData()
    } catch (err) {
      toast.error(err.response?.data?.message || 'فشل تقديم الطلب')
    } finally {
      setSubmitting(false)
    }
  }

  const updateStatus = async (id, status) => {
    try {
      await leavesAPI.updateStatus(id, { status })
      toast.success('تم تحديث حالة الطلب')
      fetchData()
    } catch {
      toast.error('فشل التحديث')
    }
  }

  const typeLabels = { annual: 'سنوية', sick: 'مرضية', emergency: 'طارئة', unpaid: 'بدون راتب' }
  const statusBadge = { pending: 'bg-warning text-dark', approved: 'bg-success', rejected: 'bg-danger' }
  const statusLabel = { pending: 'معلق', approved: 'مقبول', rejected: 'مرفوض' }

  return (
    <div>
      <div className="erp-page-header">
        <div>
          <h1 className="erp-page-title">إدارة الإجازات</h1>
          <div className="erp-breadcrumb">طلبات وموافقات الإجازات</div>
        </div>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>
          <i className="bi bi-plus-lg me-2" />طلب إجازة
        </button>
      </div>

      <div className="erp-card p-0 mb-4">
        <div className="table-responsive">
          <table className="erp-table">
            <thead>
              <tr>
                {isManager && <th>الموظف</th>}
                <th>نوع الإجازة</th>
                <th>الإذن</th>
                <th>الفترة</th>
                <th>المدة</th>
                <th>السبب</th>
                <th>الحالة</th>
                {isManager && <th className="text-end">الإجراءات</th>}
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={isManager ? 7 : 6} className="text-center py-5"><div className="spinner-border text-primary" /></td></tr>
              ) : leaves.length === 0 ? (
                <tr><td colSpan={isManager ? 7 : 6}><div className="erp-empty"><i className="bi bi-calendar-x" style={{ fontSize: 32, opacity: 0.3 }} /><br />لا توجد طلبات إجازة</div></td></tr>
              ) : (
                leaves.map(req => (
                  <tr key={req._id}>
                    {isManager && <td>
                      <div className="fw-600">{req.employee?.firstName} {req.employee?.lastName}</div>
                    </td>}
                    <td>{typeLabels[req.type] || req.type}</td>
                    <td>
                      {req.withPermission !== false
                        ? <span className="badge bg-success">بإذن</span>
                        : <span className="badge bg-danger">بدون إذن</span>}
                    </td>
                    <td style={{ fontSize: 13 }}>
                      {new Date(req.startDate).toLocaleDateString('ar-EG')} → {new Date(req.endDate).toLocaleDateString('ar-EG')}
                    </td>
                    <td><span className="fw-bold">{req.days}</span> يوم</td>
                    <td style={{ maxWidth: 200, whiteSpace: 'normal', fontSize: 13 }}>{req.reason || '—'}</td>
                    <td><span className={`badge ${statusBadge[req.status]}`}>{statusLabel[req.status]}</span></td>
                    {isManager && (
                      <td className="text-end">
                        {req.status === 'pending' ? (
                          <>
                            <button className="btn btn-sm btn-success me-1" onClick={() => updateStatus(req._id, 'approved')}><i className="bi bi-check-lg" /></button>
                            <button className="btn btn-sm btn-danger" onClick={() => updateStatus(req._id, 'rejected')}><i className="bi bi-x-lg" /></button>
                          </>
                        ) : <span className="text-muted" style={{ fontSize: 12 }}>تم الرد</span>}
                      </td>
                    )}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Leave Request Modal - Pure React */}
      {showModal && (
        <>
          <div className="position-fixed" style={{ top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,.5)', zIndex: 1050 }} onClick={() => setShowModal(false)} />
          <div className="position-fixed d-flex align-items-center justify-content-center" style={{ top: 0, left: 0, right: 0, bottom: 0, zIndex: 1051 }}>
            <div className="erp-card p-0" style={{ width: 500, maxWidth: '95vw', maxHeight: '90vh', overflow: 'auto' }} onClick={e => e.stopPropagation()}>
              <form onSubmit={handleSubmit}>
                <div className="p-3 border-bottom d-flex justify-content-between align-items-center" style={{ borderColor: 'var(--border)' }}>
                  <h5 className="mb-0 fw-bold">طلب إجازة جديدة</h5>
                  <button type="button" className="btn btn-sm btn-light" onClick={() => setShowModal(false)}>✕</button>
                </div>
                <div className="p-3">
                  {isManager && (
                    <div className="mb-3">
                      <label className="form-label">الموظف *</label>
                      <select className="form-select" value={form.employee || ''} onChange={e => setForm({ ...form, employee: e.target.value })} required>
                        <option value="">-- اختر الموظف --</option>
                        {employees.map(emp => <option key={emp._id} value={emp._id}>{emp.firstName} {emp.lastName}</option>)}
                      </select>
                    </div>
                  )}
                  <div className="mb-3">
                    <label className="form-label">نوع الإجازة</label>
                    <select className="form-select" value={form.type} onChange={e => setForm({ ...form, type: e.target.value })}>
                      <option value="annual">سنوية</option>
                      <option value="sick">مرضية</option>
                      <option value="emergency">طارئة</option>
                      <option value="unpaid">بدون راتب</option>
                    </select>
                  </div>
                  <div className="row g-3 mb-3">
                    <div className="col-6">
                      <label className="form-label">من تاريخ</label>
                      <input type="date" className="form-control" value={form.startDate} onChange={e => setForm({ ...form, startDate: e.target.value })} required />
                    </div>
                    <div className="col-6">
                      <label className="form-label">إلى تاريخ</label>
                      <input type="date" className="form-control" value={form.endDate} onChange={e => setForm({ ...form, endDate: e.target.value })} required />
                    </div>
                  </div>
                  <div className="mb-3">
                    <label className="form-label">السبب</label>
                    <textarea className="form-control" rows="3" value={form.reason} onChange={e => setForm({ ...form, reason: e.target.value })} required></textarea>
                  </div>
                </div>
                <div className="p-3 border-top d-flex justify-content-end gap-2" style={{ borderColor: 'var(--border)' }}>
                  <button type="button" className="btn btn-outline-secondary" onClick={() => setShowModal(false)}>إلغاء</button>
                  <button type="submit" className="btn btn-primary" disabled={submitting}>
                    {submitting ? 'جاري الإرسال...' : 'تقديم الطلب'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </>
      )}
    </div>
  )
}
