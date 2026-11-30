import React, { useState, useEffect } from 'react'
import { departmentsAPI } from '../../api/employees.api'
import toast from 'react-hot-toast'
import { useAuth } from '../../context/AuthContext'

export default function DepartmentList() {
  const { hasRole } = useAuth()
  const canEdit = hasRole('super_admin', 'admin', 'hr')
  const [departments, setDepartments] = useState([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [form, setForm] = useState({ name: '', description: '', color: '#6366f1' })
  const [submitting, setSubmitting] = useState(false)

  const fetch = async () => {
    setLoading(true)
    try {
      const { data } = await departmentsAPI.getAll({ limit: 100 })
      setDepartments(data.data)
    } catch {
      toast.error('فشل جلب الأقسام')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { fetch() }, [])

  const handleOpenModal = (dept = null) => {
    if (dept) {
      setEditingId(dept._id)
      setForm({ name: dept.name, description: dept.description || '', color: dept.color || '#6366f1' })
    } else {
      setEditingId(null)
      setForm({ name: '', description: '', color: '#6366f1' })
    }
    setShowModal(true)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSubmitting(true)
    try {
      if (editingId) {
        await departmentsAPI.update(editingId, form)
        toast.success('تم تحديث القسم بنجاح')
      } else {
        await departmentsAPI.create(form)
        toast.success('تم إنشاء القسم بنجاح')
      }
      setShowModal(false)
      fetch()
    } catch (err) {
      toast.error(err.response?.data?.message || 'فشل حفظ القسم')
    } finally {
      setSubmitting(false)
    }
  }

  const handleDelete = async (id) => {
    if (!window.confirm('هل أنت متأكد من حذف هذا القسم؟ قد يؤثر ذلك على الموظفين المسجلين به.')) return
    try {
      await departmentsAPI.delete(id)
      toast.success('تم حذف القسم بنجاح')
      fetch()
    } catch (err) {
      toast.error(err.response?.data?.message || 'فشل الحذف')
    }
  }

  return (
    <div>
      <div className="erp-page-header">
        <div>
          <h1 className="erp-page-title">الأقسام</h1>
          <div className="erp-breadcrumb">إدارة الهيكل التنظيمي للشركة</div>
        </div>
        {canEdit && (
          <button className="btn btn-primary" onClick={() => handleOpenModal()}>
            <i className="bi bi-plus-lg me-2" />قسم جديد
          </button>
        )}
      </div>

      <div className="row g-4">
        {loading ? (
          <div className="col-12 text-center py-5"><div className="spinner-border text-primary" /></div>
        ) : departments.length === 0 ? (
          <div className="col-12"><div className="erp-card p-5 text-center text-muted"><i className="bi bi-diagram-3 d-block fs-1 mb-3 opacity-50" />لا يوجد أقسام مضافة</div></div>
        ) : (
          departments.map(dept => (
            <div className="col-12 col-md-6 col-lg-4" key={dept._id}>
              <div className="erp-card p-4 h-100 position-relative overflow-hidden" style={{ borderTop: `4px solid ${dept.color}` }}>
                <div className="d-flex justify-content-between align-items-start mb-3">
                  <div>
                    <h5 className="fw-800 mb-1">{dept.name}</h5>
                  </div>
                  <div className="p-2 rounded bg-opacity-10" style={{ backgroundColor: `${dept.color}20`, color: dept.color }}>
                    <i className="bi bi-diagram-2 fs-5" />
                  </div>
                </div>
                
                <p className="text-muted mb-4" style={{ fontSize: 13, minHeight: 40 }}>
                  {dept.description || 'لا يوجد وصف متاح لهذا القسم.'}
                </p>

                <div className="d-flex justify-content-between align-items-center mt-auto pt-3 border-top" style={{ borderColor: 'var(--border)' }}>
                  <div className="text-muted" style={{ fontSize: 13 }}>
                    <i className="bi bi-people-fill me-2" />
                    <span className="fw-700 text-dark">{dept.employeeCount || 0}</span> موظف
                  </div>
                  {canEdit && (
                    <div>
                      <button className="btn btn-sm btn-light border me-1" title="تعديل" onClick={() => handleOpenModal(dept)}>
                        <i className="bi bi-pencil text-warning" />
                      </button>
                      <button className="btn btn-sm btn-light border" title="حذف" onClick={() => handleDelete(dept._id)}>
                        <i className="bi bi-trash text-danger" />
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Modal */}
      {showModal && (
        <>
          <div className="position-fixed" style={{ top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,.5)', zIndex: 1050 }} onClick={() => setShowModal(false)} />
          <div className="position-fixed d-flex align-items-center justify-content-center" style={{ top: 0, left: 0, right: 0, bottom: 0, zIndex: 1051 }}>
            <div className="erp-card p-0" style={{ width: 450, maxWidth: '95vw' }} onClick={e => e.stopPropagation()}>
              <form onSubmit={handleSubmit}>
                <div className="p-3 border-bottom d-flex justify-content-between align-items-center" style={{ borderColor: 'var(--border)' }}>
                  <h5 className="mb-0 fw-bold">{editingId ? 'تعديل قسم' : 'قسم جديد'}</h5>
                  <button type="button" className="btn btn-sm btn-light" onClick={() => setShowModal(false)}>✕</button>
                </div>
                <div className="p-3">
                  <div className="mb-3">
                    <label className="form-label">اسم القسم *</label>
                    <input type="text" className="form-control" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} required />
                  </div>
                  <div className="mb-3">
                    <label className="form-label">الوصف</label>
                    <textarea className="form-control" rows="3" value={form.description} onChange={e => setForm({ ...form, description: e.target.value })}></textarea>
                  </div>
                  <div className="mb-3">
                    <label className="form-label">اللون المميز (اختياري)</label>
                    <input type="color" className="form-control form-control-color w-100" value={form.color} onChange={e => setForm({ ...form, color: e.target.value })} title="اختر اللون" />
                  </div>
                </div>
                <div className="p-3 border-top d-flex justify-content-end gap-2" style={{ borderColor: 'var(--border)' }}>
                  <button type="button" className="btn btn-outline-secondary" onClick={() => setShowModal(false)}>إلغاء</button>
                  <button type="submit" className="btn btn-primary" disabled={submitting}>
                    {submitting ? 'جاري الحفظ...' : 'حفظ القسم'}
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
