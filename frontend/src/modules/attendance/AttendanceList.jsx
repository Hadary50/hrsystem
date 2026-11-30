import React, { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { attendanceAPI } from '../../api/attendance.api'
import toast from 'react-hot-toast'
import { useAuth } from '../../context/AuthContext'

export default function AttendanceList() {
  const { hasRole } = useAuth()
  const canEdit = hasRole('super_admin', 'admin', 'hr')
  const [records, setRecords] = useState([])
  const [loading, setLoading] = useState(true)
  const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0, pages: 0 })
  const [filters, setFilters] = useState({ status: '', dateFrom: '', dateTo: '' })

  const fetch = async (page = 1) => {
    setLoading(true)
    try {
      const { data } = await attendanceAPI.getAll({ page, limit: pagination.limit, ...filters })
      setRecords(data.data)
      setPagination(data.pagination)
    } catch {
      toast.error('فشل جلب سجلات الحضور')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { fetch(1) }, [filters])

  const exportExcel = async () => {
    try {
      const res = await attendanceAPI.exportExcel(filters)
      const url = window.URL.createObjectURL(new Blob([res.data]))
      const link = document.createElement('a')
      link.href = url
      link.setAttribute('download', `attendance_${Date.now()}.xlsx`)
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
          <h1 className="erp-page-title">سجل الحضور والانصراف</h1>
          <div className="erp-breadcrumb">متابعة حضور وانصراف الموظفين اليومي</div>
        </div>
        <div className="d-flex gap-2">
          <button className="btn btn-outline-success" onClick={exportExcel}>
            <i className="bi bi-file-earmark-excel me-2" />تصدير
          </button>
          {canEdit && (
            <Link to="/attendance/import" className="btn btn-primary">
              <i className="bi bi-cloud-upload me-2" />استيراد البصمة
            </Link>
          )}
        </div>
      </div>

      <div className="erp-card p-0 mb-4">
        {/* Filters */}
        <div className="p-3 border-bottom bg-light bg-opacity-50" style={{ borderColor: 'var(--border)' }}>
          <div className="row g-2">
            <div className="col-md-3">
              <select className="form-select" value={filters.status} onChange={e => setFilters(f => ({ ...f, status: e.target.value }))}>
                <option value="">جميع الحالات</option>
                <option value="present">حاضر</option>
                <option value="late">متأخر</option>
                <option value="absent">غائب</option>
                <option value="half_day">نصف يوم</option>
              </select>
            </div>
            <div className="col-md-3">
              <input type="date" className="form-control" placeholder="من تاريخ" value={filters.dateFrom} onChange={e => setFilters(f => ({ ...f, dateFrom: e.target.value }))} title="من تاريخ" />
            </div>
            <div className="col-md-3">
              <input type="date" className="form-control" placeholder="إلى تاريخ" value={filters.dateTo} onChange={e => setFilters(f => ({ ...f, dateTo: e.target.value }))} title="إلى تاريخ" />
            </div>
            <div className="col-md-3">
              <button className="btn btn-outline-secondary w-100" onClick={() => setFilters({ status: '', dateFrom: '', dateTo: '' })}>مسح الفلاتر</button>
            </div>
          </div>
        </div>

        <div className="table-responsive">
          <table className="erp-table">
            <thead>
              <tr>
                <th>الموظف</th>
                <th>التاريخ</th>
                <th>الحضور</th>
                <th>الانصراف</th>
                <th>ساعات العمل</th>
                <th>التأخير / الإضافي</th>
                <th>الحالة</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan="7" className="text-center py-5"><div className="spinner-border text-primary" /></td></tr>
              ) : records.length === 0 ? (
                <tr><td colSpan="7"><div className="erp-empty"><i className="bi bi-clock-history" />لا توجد سجلات</div></td></tr>
              ) : (
                records.map(record => (
                  <tr key={record._id}>
                    <td>
                      <div className="fw-600">{record.employee?.firstName} {record.employee?.lastName}</div>
                      <div className="text-muted" style={{ fontSize: 12 }}>{record.employee?.employeeId}</div>
                    </td>
                    <td>{new Date(record.date).toLocaleDateString('ar-EG')}</td>
                    <td className="text-success fw-600">{record.checkIn || '—'}</td>
                    <td className="text-danger fw-600">{record.checkOut || '—'}</td>
                    <td>{record.workingHours ? (record.workingHours / 60).toFixed(1) + ' س' : '—'}</td>
                    <td>
                      <div style={{ fontSize: 13 }}>
                        {record.lateMinutes > 0 ? <span className="text-danger">تأخير: {record.lateMinutes} د</span> : ''}
                        {record.lateMinutes > 0 && record.overtimeMinutes > 0 && <br/>}
                        {record.overtimeMinutes > 0 ? <span className="text-success">إضافي: {record.overtimeMinutes} د</span> : ''}
                        {record.lateMinutes === 0 && record.overtimeMinutes === 0 && <span className="text-muted">—</span>}
                      </div>
                    </td>
                    <td>
                      {record.status === 'present' && <span className="erp-badge erp-badge-success">حاضر</span>}
                      {record.status === 'late' && <span className="erp-badge erp-badge-warning">متأخر</span>}
                      {record.status === 'absent' && <span className="erp-badge erp-badge-danger">غائب</span>}
                      {record.status === 'half_day' && <span className="erp-badge erp-badge-info">نصف يوم</span>}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {pagination.pages > 1 && (
          <div className="p-3 border-top d-flex justify-content-between align-items-center" style={{ borderColor: 'var(--border)' }}>
            <span className="text-muted" style={{ fontSize: 13 }}>إجمالي: <span className="fw-bold">{pagination.total}</span> سجل</span>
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
