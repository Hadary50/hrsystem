import React, { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { attendanceAPI } from '../../api/attendance.api'
import { employeesAPI } from '../../api/employees.api'
import toast from 'react-hot-toast'
import { useAuth } from '../../context/AuthContext'

export default function AttendanceList() {
  const { hasRole } = useAuth()
  const canEdit = hasRole('super_admin', 'admin', 'hr')
  const [records, setRecords] = useState([])
  const [summary, setSummary] = useState({ presentDays: 0, absentDays: 0, overtimeDays: 0, overtimeMinutes: 0, lateMinutes: 0 })
  const [loading, setLoading] = useState(true)
  const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0, pages: 0 })
  const [filters, setFilters] = useState({ status: '', dateFrom: '', dateTo: '', search: '' })
  const [showManual, setShowManual] = useState(false)
  const [employees, setEmployees] = useState([])
  const [manual, setManual] = useState({
    employee: '',
    date: new Date().toISOString().slice(0, 10),
    status: 'present',
    checkInTime: '09:00',
    checkOutTime: '17:00',
    notes: '',
  })

  useEffect(() => {
    if (canEdit) {
      employeesAPI.getAll({ limit: 500, status: 'active' }).then(res => {
        setEmployees(res.data?.data || res.data?.employees || [])
      }).catch(() => {})
    }
  }, [canEdit])

  const handleManualSubmit = async (e) => {
    e.preventDefault()
    if (!manual.employee) return toast.error('اختر الموظف أولاً')
    try {
      const payload = {
        employee: manual.employee,
        date: manual.date,
        status: manual.status,
        notes: manual.notes,
        checkIn: manual.status !== 'absent' && manual.checkInTime ? `${manual.date}T${manual.checkInTime}:00` : undefined,
        checkOut: manual.status !== 'absent' && manual.checkOutTime ? `${manual.date}T${manual.checkOutTime}:00` : undefined,
      }
      await attendanceAPI.record(payload)
      toast.success('تم تسجيل الحضور بنجاح')
      setShowManual(false)
      fetch(1)
    } catch (err) {
      toast.error(err.response?.data?.message || 'فشل تسجيل الحضور')
    }
  }

  const fetch = async (page = 1) => {
    setLoading(true)
    try {
      const { data } = await attendanceAPI.getAll({ page, limit: pagination.limit, ...filters })
      setRecords(data.data)
      if (data.summary) setSummary(data.summary)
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
            <>
              <button className="btn btn-outline-primary" onClick={() => setShowManual(v => !v)}>
                <i className="bi bi-plus-circle me-2" />تسجيل يدوي
              </button>
              <Link to="/attendance/import" className="btn btn-primary">
                <i className="bi bi-cloud-upload me-2" />استيراد البصمة
              </Link>
            </>
          )}
        </div>
      </div>

      {showManual && (
        <form className="erp-card p-3 mb-4" onSubmit={handleManualSubmit}>
          <h6 className="fw-700 mb-3">تسجيل حضور / غياب يدوي</h6>
          <div className="row g-3">
            <div className="col-md-3">
              <label className="form-label">الموظف *</label>
              <select className="form-select" value={manual.employee} onChange={e => setManual(p => ({ ...p, employee: e.target.value }))} required>
                <option value="">-- اختر الموظف --</option>
                {employees.map(emp => (
                  <option key={emp._id} value={emp._id}>{emp.firstName} {emp.lastName} ({emp.employeeId})</option>
                ))}
              </select>
            </div>
            <div className="col-md-2">
              <label className="form-label">التاريخ *</label>
              <input type="date" className="form-control" value={manual.date} onChange={e => setManual(p => ({ ...p, date: e.target.value }))} required />
            </div>
            <div className="col-md-2">
              <label className="form-label">الحالة *</label>
              <select className="form-select" value={manual.status} onChange={e => setManual(p => ({ ...p, status: e.target.value }))}>
                <option value="present">حاضر</option>
                <option value="absent">غائب</option>
                <option value="late">متأخر</option>
                <option value="half_day">نصف يوم</option>
                <option value="on_leave">إجازة</option>
              </select>
            </div>
            <div className="col-md-2">
              <label className="form-label">وقت الحضور</label>
              <input type="time" className="form-control" value={manual.checkInTime} onChange={e => setManual(p => ({ ...p, checkInTime: e.target.value }))} disabled={manual.status === 'absent'} />
            </div>
            <div className="col-md-2">
              <label className="form-label">وقت الانصراف</label>
              <input type="time" className="form-control" value={manual.checkOutTime} onChange={e => setManual(p => ({ ...p, checkOutTime: e.target.value }))} disabled={manual.status === 'absent'} />
            </div>
            <div className="col-md-1 d-flex align-items-end">
              <button type="submit" className="btn btn-success w-100">حفظ</button>
            </div>
          </div>
        </form>
      )}

      <div className="erp-card p-0 mb-4">
        {/* Filters */}
        <div className="p-3 border-bottom bg-light bg-opacity-50" style={{ borderColor: 'var(--border)' }}>
          <div className="row g-2">
            <div className="col-md-3">
              <input
                type="text"
                className="form-control"
                placeholder="بحث باسم الموظف أو الكود..."
                value={filters.search}
                onChange={e => setFilters(f => ({ ...f, search: e.target.value }))}
              />
            </div>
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

        <div className="p-3 border-bottom bg-light d-flex flex-wrap gap-3" style={{ fontSize: 13 }}>
          <span><strong>أيام الحضور:</strong> <span className="badge bg-success">{summary.presentDays}</span></span>
          <span><strong>أيام الغياب:</strong> <span className="badge bg-danger">{summary.absentDays}</span></span>
          <span><strong>أيام الإضافي:</strong> <span className="badge bg-primary">{summary.overtimeDays}</span></span>
          <span><strong>ساعات الإضافي:</strong> <span className="badge bg-info text-dark">{((summary.overtimeMinutes || 0) / 60).toFixed(1)} ساعة</span></span>
          <span><strong>دقائق التأخير:</strong> <span className="badge bg-warning text-dark">{summary.lateMinutes || 0} د</span></span>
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
                <th>دقائق التأخير</th>
                <th>الإضافي</th>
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
                    <td className="text-success fw-600">
                      {record.checkIn ? (isNaN(new Date(record.checkIn).getTime()) ? record.checkIn : new Date(record.checkIn).toLocaleTimeString('ar-EG', { timeZone: 'Africa/Cairo', hour: '2-digit', minute: '2-digit' })) : '—'}
                    </td>
                    <td className="text-danger fw-600">
                      {record.checkOut ? (isNaN(new Date(record.checkOut).getTime()) ? record.checkOut : new Date(record.checkOut).toLocaleTimeString('ar-EG', { timeZone: 'Africa/Cairo', hour: '2-digit', minute: '2-digit' })) : '—'}
                    </td>
                    <td>{record.workingHours ? (record.workingHours / 60).toFixed(1) + ' س' : '—'}</td>
                    <td>
                      {record.lateMinutes > 0
                        ? <span className="badge bg-warning text-dark">{record.lateMinutes} دقيقة</span>
                        : <span className="text-muted">0</span>}
                    </td>
                    <td>
                      {record.overtimeMinutes > 0
                        ? <span className="badge bg-success">{record.overtimeMinutes} دقيقة</span>
                        : <span className="text-muted">0</span>}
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
