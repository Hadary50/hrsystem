import React, { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { employeesAPI } from '../../api/employees.api'
import toast from 'react-hot-toast'
import { useAuth } from '../../context/AuthContext'

export default function EmployeeList() {
  const { hasRole } = useAuth()
  const canEdit = hasRole('super_admin', 'admin', 'hr')
  const [employees, setEmployees] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0, pages: 0 })

  const fetch = async (page = 1) => {
    setLoading(true)
    try {
      const { data } = await employeesAPI.getAll({ page, limit: pagination.limit, search })
      setEmployees(data.data)
      setPagination(data.pagination)
    } catch {
      toast.error('فشل جلب قائمة الموظفين')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    const timer = setTimeout(() => fetch(1), 500)
    return () => clearTimeout(timer)
  }, [search])

  const handleDelete = async (id) => {
    if (!window.confirm('هل أنت متأكد من حذف هذا الموظف؟')) return
    try {
      await employeesAPI.delete(id)
      toast.success('تم حذف الموظف بنجاح')
      fetch(pagination.page)
    } catch {
      toast.error('فشل الحذف')
    }
  }

  const exportExcel = async () => {
    try {
      const res = await employeesAPI.exportExcel()
      const url = window.URL.createObjectURL(new Blob([res.data]))
      const link = document.createElement('a')
      link.href = url
      link.setAttribute('download', `employees_${Date.now()}.xlsx`)
      document.body.appendChild(link)
      link.click()
      link.remove()
    } catch {
      toast.error('فشل تصدير Excel')
    }
  }

  return (
    <div>
      <div className="erp-page-header">
        <div>
          <h1 className="erp-page-title">الموظفون</h1>
          <div className="erp-breadcrumb">إدارة قائمة الموظفين وبياناتهم</div>
        </div>
        <div className="d-flex gap-2">
          {canEdit && (
            <Link to="/employees/import" className="btn btn-outline-primary">
              <i className="bi bi-cloud-arrow-up me-2" />استيراد
            </Link>
          )}
          <button className="btn btn-outline-success" onClick={exportExcel}>
            <i className="bi bi-file-earmark-excel me-2" />تصدير
          </button>
          {canEdit && (
            <Link to="/employees/new" className="btn btn-primary">
              <i className="bi bi-plus-lg me-2" />إضافة موظف
            </Link>
          )}
        </div>
      </div>

      <div className="erp-card p-0 mb-4">
        <div className="p-3 border-bottom d-flex align-items-center gap-3" style={{ borderColor: 'var(--border)' }}>
          <div className="input-group" style={{ maxWidth: 300 }}>
            <span className="input-group-text bg-transparent border-end-0 text-muted"><i className="bi bi-search" /></span>
            <input type="text" className="form-control border-start-0 ps-0" placeholder="بحث بالاسم، الإيميل، رقم الوظيفة..." value={search} onChange={e => setSearch(e.target.value)} />
          </div>
        </div>

        <div className="table-responsive">
          <table className="erp-table">
            <thead>
              <tr>
                <th>الموظف</th>
                <th>رقم الوظيفة</th>
                <th>القسم</th>
                <th>المسمى الوظيفي</th>
                <th>الشيفت</th>
                <th>الحالة</th>
                <th className="text-end">الإجراءات</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan="6" className="text-center py-5"><div className="spinner-border text-primary" /></td></tr>
              ) : employees.length === 0 ? (
                <tr><td colSpan="6"><div className="erp-empty"><i className="bi bi-people" />لا يوجد موظفين</div></td></tr>
              ) : (
                employees.map(emp => (
                  <tr key={emp._id}>
                    <td>
                      <div className="d-flex align-items-center gap-3">
                        {emp.avatar ? <img src={emp.avatar} className="erp-avatar" alt="" /> : <div className="erp-avatar-placeholder">{emp.firstName?.charAt(0)}</div>}
                        <div>
                          <div className="fw-600" style={{ color: 'var(--text)' }}>{emp.firstName} {emp.lastName}</div>
                          <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{emp.email}</div>
                        </div>
                      </div>
                    </td>
                    <td><span className="text-muted">{emp.employeeId}</span></td>
                    <td>
                      <span className="erp-badge" style={{ background: `${emp.department?.color}20`, color: emp.department?.color }}>
                        {emp.department?.name || '—'}
                      </span>
                    </td>
                    <td>{emp.position}</td>
                    <td>
                      {emp.shift ? (
                        <span className="badge" style={{ backgroundColor: emp.shift.color, color: '#fff' }}>
                          <i className="bi bi-clock me-1" />{emp.shift.name}
                        </span>
                      ) : (
                        <span className="text-muted">—</span>
                      )}
                    </td>
                    <td>
                      {emp.status === 'active' && <span className="erp-badge erp-badge-success">نشط</span>}
                      {emp.status === 'inactive' && <span className="erp-badge erp-badge-secondary">غير نشط</span>}
                      {emp.status === 'on_leave' && <span className="erp-badge erp-badge-warning">في إجازة</span>}
                      {emp.status === 'terminated' && <span className="erp-badge erp-badge-danger">مفصول</span>}
                    </td>
                    <td className="text-end">
                      <Link to={`/employees/${emp._id}`} className="btn btn-sm btn-light me-2" title="عرض الملف">
                        <i className="bi bi-eye text-primary" />
                      </Link>
                      {canEdit && (
                        <>
                          <Link to={`/employees/edit/${emp._id}`} className="btn btn-sm btn-light me-2" title="تعديل">
                            <i className="bi bi-pencil text-warning" />
                          </Link>
                          <button className="btn btn-sm btn-light" title="حذف" onClick={() => handleDelete(emp._id)}>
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

        {/* Pagination */}
        {pagination.pages > 1 && (
          <div className="p-3 border-top d-flex justify-content-between align-items-center" style={{ borderColor: 'var(--border)' }}>
            <span className="text-muted" style={{ fontSize: 13 }}>
              إجمالي: <span className="fw-bold">{pagination.total}</span> موظف
            </span>
            <div className="d-flex gap-1">
              <button className="btn btn-sm btn-outline-secondary" disabled={pagination.page === 1} onClick={() => fetch(pagination.page - 1)}>السابق</button>
              <button className="btn btn-sm btn-outline-secondary" disabled={pagination.page === pagination.pages} onClick={() => fetch(pagination.page + 1)}>التالي</button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
