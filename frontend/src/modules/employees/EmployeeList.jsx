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
  const [limit, setLimit] = useState(10)
  const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0, pages: 0 })
  const [showColMenu, setShowColMenu] = useState(false)
  const ALL_COLS = [
    { key: 'employeeId', label: 'الكود الوظيفي' },
    { key: 'biometricId', label: 'كود البصمة' },
    { key: 'arabicName', label: 'الاسم بالعربية' },
    { key: 'englishName', label: 'الاسم بالإنجليزية' },
    { key: 'position', label: 'المسمى الوظيفي' },
    { key: 'department', label: 'القسم' },
    { key: 'workLocation', label: 'الموقع' },
    { key: 'collarType', label: 'التصنيف' },
    { key: 'nationalId', label: 'الرقم القومي' },
    { key: 'phone', label: 'رقم الموبايل' },
    { key: 'insuranceNumber', label: 'الرقم التأميني' },
    { key: 'hireDate', label: 'تاريخ التعيين' },
    { key: 'dateOfBirth', label: 'تاريخ الميلاد' },
    { key: 'shift', label: 'الشيفت' },
    { key: 'restDays', label: 'أيام الراحة' },
    { key: 'leaveBalance', label: 'رصيد الإجازات' },
    { key: 'status', label: 'الحالة' },
    { key: 'notes', label: 'ملاحظات' },
  ]
  const [visibleCols, setVisibleCols] = useState(() => {
    const obj = {}
    ALL_COLS.forEach(c => { obj[c.key] = true })
    return obj
  })

  const fetch = async (page = 1, customLimit = limit) => {
    setLoading(true)
    try {
      const { data } = await employeesAPI.getAll({ page, limit: customLimit, search })
      setEmployees(data.data)
      setPagination(data.pagination)
    } catch {
      toast.error('فشل جلب قائمة الموظفين')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    const timer = setTimeout(() => fetch(1, limit), 400)
    return () => clearTimeout(timer)
  }, [search, limit])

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
        <div className="p-3 border-bottom d-flex flex-wrap align-items-center justify-content-between gap-3" style={{ borderColor: 'var(--border)' }}>
          <div className="input-group" style={{ maxWidth: 300 }}>
            <span className="input-group-text bg-transparent border-end-0 text-muted"><i className="bi bi-search" /></span>
            <input type="text" className="form-control border-start-0 ps-0" placeholder="بحث بالاسم، الإيميل، رقم الوظيفة..." value={search} onChange={e => setSearch(e.target.value)} />
          </div>
          <div className="d-flex align-items-center gap-2">
            <select className="form-select form-select-sm" style={{ width: 'auto' }} value={limit} onChange={e => setLimit(Number(e.target.value))}>
              <option value={10}>عرض 10</option>
              <option value={25}>عرض 25</option>
              <option value={50}>عرض 50</option>
              <option value={100}>عرض 100</option>
              <option value={1000}>عرض الكل</option>
            </select>
            <div className="position-relative">
              <button type="button" className="btn btn-sm btn-outline-secondary" onClick={() => setShowColMenu(v => !v)}>
                <i className="bi bi-layout-three-columns me-1" />الأعمدة
              </button>
              {showColMenu && (
                <div className="position-absolute end-0 mt-1 p-2 bg-white border rounded shadow" style={{ zIndex: 1050, minWidth: 210, maxHeight: 320, overflowY: 'auto' }}>
                  {ALL_COLS.map(c => (
                    <div className="form-check" key={c.key}>
                      <input className="form-check-input" type="checkbox" id={`col_${c.key}`} checked={visibleCols[c.key]} onChange={e => setVisibleCols(p => ({ ...p, [c.key]: e.target.checked }))} />
                      <label className="form-check-label" htmlFor={`col_${c.key}`} style={{ fontSize: 13 }}>{c.label}</label>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="table-responsive">
          <table className="erp-table" style={{ tableLayout: 'auto' }}>
            <thead>
              <tr>
                {ALL_COLS.filter(c => visibleCols[c.key]).map(c => (
                  <th key={c.key} style={{ resize: 'horizontal', overflow: 'hidden', minWidth: 100, whiteSpace: 'nowrap' }}>{c.label}</th>
                ))}
                <th className="text-end">الإجراءات</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={ALL_COLS.length + 1} className="text-center py-5"><div className="spinner-border text-primary" /></td></tr>
              ) : employees.length === 0 ? (
                <tr><td colSpan={ALL_COLS.length + 1}><div className="erp-empty"><i className="bi bi-people" />لا يوجد موظفين</div></td></tr>
              ) : (
                employees.map(emp => (
                  <tr key={emp._id}>
                    {visibleCols.employeeId && <td><span className="text-muted">{emp.employeeId}</span></td>}
                    {visibleCols.biometricId && <td>{emp.biometricId || emp.employeeId || '—'}</td>}
                    {visibleCols.arabicName && <td className="fw-600">{emp.arabicName || `${emp.firstName || ''} ${emp.lastName || ''}`.trim()}</td>}
                    {visibleCols.englishName && <td>{emp.englishName || '—'}</td>}
                    {visibleCols.position && <td>{emp.position || '—'}</td>}
                    {visibleCols.department && (
                      <td>
                        <span className="erp-badge" style={{ background: `${emp.department?.color}20`, color: emp.department?.color }}>
                          {emp.department?.name || '—'}
                        </span>
                      </td>
                    )}
                    {visibleCols.workLocation && <td>{emp.workLocation || '—'}</td>}
                    {visibleCols.collarType && <td>{emp.collarType === 'blue_collar' ? 'بلو كولر' : 'وايت كولر'}</td>}
                    {visibleCols.nationalId && <td>{emp.nationalId || '—'}</td>}
                    {visibleCols.phone && <td>{emp.phone || '—'}</td>}
                    {visibleCols.insuranceNumber && <td>{emp.insuranceNumber || '—'}</td>}
                    {visibleCols.hireDate && <td>{emp.hireDate ? new Date(emp.hireDate).toLocaleDateString('ar-EG') : '—'}</td>}
                    {visibleCols.dateOfBirth && <td>{emp.dateOfBirth ? new Date(emp.dateOfBirth).toLocaleDateString('ar-EG') : '—'}</td>}
                    {visibleCols.shift && (
                      <td>
                        {emp.shift ? (
                          <span className="badge" style={{ backgroundColor: emp.shift.color, color: '#fff' }}>
                            <i className="bi bi-clock me-1" />{emp.shift.name}
                          </span>
                        ) : '—'}
                      </td>
                    )}
                    {visibleCols.restDays && <td>{emp.restDays || '—'}</td>}
                    {visibleCols.leaveBalance && <td>{typeof emp.leaveBalance === 'object' && emp.leaveBalance !== null ? (emp.leaveBalance.annual ?? 21) : (emp.leaveBalance ?? 21)} يوم</td>}
                    {visibleCols.status && (
                      <td>
                        {emp.status === 'active' && <span className="erp-badge erp-badge-success">نشط</span>}
                        {emp.status === 'inactive' && <span className="erp-badge erp-badge-secondary">غير نشط</span>}
                        {emp.status === 'on_leave' && <span className="erp-badge erp-badge-warning">في إجازة</span>}
                        {emp.status === 'terminated' && <span className="erp-badge erp-badge-danger">مفصول</span>}
                      </td>
                    )}
                    {visibleCols.notes && <td>{emp.notes || '—'}</td>}
                    <td className="text-end" style={{ whiteSpace: 'nowrap' }}>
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
