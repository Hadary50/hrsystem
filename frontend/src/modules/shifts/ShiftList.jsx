import React, { useState, useEffect } from 'react'
import { shiftsAPI } from '../../api/shifts.api'
import toast from 'react-hot-toast'
import { useAuth } from '../../context/AuthContext'

export default function ShiftList() {
  const { hasRole } = useAuth()
  const canEdit = hasRole('super_admin', 'admin', 'hr')
  const [shifts, setShifts] = useState([])
  const [loading, setLoading] = useState(true)

  // Modal states
  const [showModal, setShowModal] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isEdit, setIsEdit] = useState(false)
  const [form, setForm] = useState({ name: '', startTime: '', endTime: '', color: '#0d6efd', status: 'active' })
  const [editingId, setEditingId] = useState(null)

  const fetchData = async () => {
    try {
      const { data } = await shiftsAPI.getAll()
      setShifts(data.shifts || [])
    } catch {
      toast.error('فشل جلب الشيفتات')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { fetchData() }, [])

  const handleSubmit = async (e) => {
    e.preventDefault()
    setIsSubmitting(true)
    try {
      if (isEdit) {
        await shiftsAPI.update(editingId, form)
        toast.success('تم تحديث الشيفت بنجاح')
      } else {
        await shiftsAPI.create(form)
        toast.success('تم إضافة الشيفت بنجاح')
      }
      setShowModal(false)
      fetchData()
    } catch (err) {
      toast.error(err.response?.data?.message || 'حدث خطأ')
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleDelete = async (id) => {
    if (!window.confirm('هل أنت متأكد من حذف هذا الشيفت؟ (قد يؤثر على الموظفين المرتبطين به)')) return;
    try {
      await shiftsAPI.delete(id)
      toast.success('تم الحذف بنجاح')
      fetchData()
    } catch {
      toast.error('فشل الحذف')
    }
  }

  const openAdd = () => {
    setIsEdit(false)
    setForm({ name: '', startTime: '', endTime: '', color: '#0d6efd', status: 'active' })
    setShowModal(true)
  }

  const openEdit = (shift) => {
    setIsEdit(true)
    setEditingId(shift._id)
    setForm({ name: shift.name, startTime: shift.startTime, endTime: shift.endTime, color: shift.color || '#0d6efd', status: shift.status })
    setShowModal(true)
  }

  return (
    <div>
      <div className="erp-page-header">
        <div>
          <h1 className="erp-page-title">إدارة الشيفتات</h1>
          <div className="erp-breadcrumb">إعداد وتخصيص فترات العمل للموظفين</div>
        </div>
        <div>
          {canEdit && (
            <button className="btn btn-primary" onClick={openAdd}>
              <i className="bi bi-plus-lg me-2" /> إضافة شيفت جديد
            </button>
          )}
        </div>
      </div>

      <div className="erp-card p-0 mb-4">
        <div className="table-responsive">
          <table className="erp-table">
            <thead>
              <tr>
                <th>اسم الشيفت</th>
                <th>وقت البداية</th>
                <th>وقت النهاية</th>
                <th>اللون المميز</th>
                <th>الحالة</th>
                <th className="text-end">الإجراءات</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan="6" className="text-center py-5"><div className="spinner-border text-primary" /></td></tr>
              ) : shifts.length === 0 ? (
                <tr><td colSpan="6"><div className="erp-empty"><i className="bi bi-clock" />لا يوجد شيفتات مضافة</div></td></tr>
              ) : (
                shifts.map(shift => (
                  <tr key={shift._id}>
                    <td className="fw-bold">{shift.name}</td>
                    <td>{shift.startTime}</td>
                    <td>{shift.endTime}</td>
                    <td>
                      <span className="badge" style={{ backgroundColor: shift.color, width: '20px', height: '20px', display: 'inline-block', borderRadius: '50%' }}></span>
                    </td>
                    <td>
                      {shift.status === 'active' ? <span className="badge bg-success">نشط</span> : <span className="badge bg-secondary">غير نشط</span>}
                    </td>
                    <td className="text-end">
                      {canEdit && (
                        <>
                          <button className="btn btn-sm btn-light me-2" onClick={() => openEdit(shift)} title="تعديل">
                            <i className="bi bi-pencil text-warning" />
                          </button>
                          <button className="btn btn-sm btn-light" onClick={() => handleDelete(shift._id)} title="حذف">
                            <i className="bi bi-trash text-danger" />
                          </button>
                        </>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal */}
      {showModal && (
        <div className="modal fade show" style={{ display: 'block', backgroundColor: 'rgba(0,0,0,0.5)' }} tabIndex="-1">
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content">
              <div className="modal-header border-bottom-0">
                <h5 className="modal-title fw-bold">{isEdit ? 'تعديل الشيفت' : 'إضافة شيفت جديد'}</h5>
                <button type="button" className="btn-close" onClick={() => setShowModal(false)}></button>
              </div>
              <div className="modal-body">
                <form onSubmit={handleSubmit}>
                  <div className="mb-3">
                    <label className="form-label">اسم الشيفت</label>
                    <input type="text" className="form-control" required value={form.name} onChange={e => setForm({...form, name: e.target.value})} placeholder="مثال: شيفت صباحي" />
                  </div>
                  <div className="row g-2 mb-3">
                    <div className="col-6">
                      <label className="form-label">وقت البداية (HH:mm)</label>
                      <input type="time" className="form-control" required value={form.startTime} onChange={e => setForm({...form, startTime: e.target.value})} />
                    </div>
                    <div className="col-6">
                      <label className="form-label">وقت النهاية (HH:mm)</label>
                      <input type="time" className="form-control" required value={form.endTime} onChange={e => setForm({...form, endTime: e.target.value})} />
                    </div>
                  </div>
                  <div className="row g-2 mb-4">
                    <div className="col-6">
                      <label className="form-label">اللون المميز</label>
                      <input type="color" className="form-control form-control-color w-100" value={form.color} onChange={e => setForm({...form, color: e.target.value})} />
                    </div>
                    <div className="col-6">
                      <label className="form-label">الحالة</label>
                      <select className="form-select" value={form.status} onChange={e => setForm({...form, status: e.target.value})}>
                        <option value="active">نشط</option>
                        <option value="inactive">غير نشط</option>
                      </select>
                    </div>
                  </div>
                  
                  <div className="d-flex justify-content-end gap-2">
                    <button type="button" className="btn btn-light" onClick={() => setShowModal(false)}>إلغاء</button>
                    <button type="submit" className="btn btn-primary" disabled={isSubmitting}>
                      {isSubmitting ? 'جاري الحفظ...' : 'حفظ'}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
