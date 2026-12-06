import React, { useState, useEffect } from 'react'
import { reportsAPI } from '../../api/reports.api'
import { employeesAPI } from '../../api/employees.api'
import toast from 'react-hot-toast'

const openPdfWindow = (title, summaryHtml, headers, rows) => {
  const w = window.open('', '_blank', 'width=1000,height=750')
  w.document.write(`
    <html dir="rtl" lang="ar">
    <head>
      <title>${title} - JK FACILITIES HR</title>
      <style>
        body { font-family: Tahoma, Arial, sans-serif; padding: 28px; color: #0f172a; }
        .header { display: flex; justify-content: space-between; align-items: center; border-bottom: 3px solid #2563eb; padding-bottom: 12px; margin-bottom: 20px; }
        .header h2 { margin: 0; color: #1e3a8a; }
        .meta { font-size: 13px; color: #475569; }
        .summary { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 12px 16px; margin-bottom: 18px; font-size: 14px; }
        table { width: 100%; border-collapse: collapse; font-size: 13px; }
        th, td { border: 1px solid #cbd5e1; padding: 8px 10px; text-align: right; }
        th { background: #1e293b; color: #fff; }
        tr:nth-child(even) { background: #f8fafc; }
        @media print { button { display: none; } }
      </style>
    </head>
    <body>
      <div class="header">
        <div>
          <h2>JK FACILITIES HR</h2>
          <div style="font-size:15px;font-weight:bold;margin-top:4px">${title}</div>
        </div>
        <div class="meta">تاريخ التقرير: ${new Date().toLocaleDateString('ar-EG')}</div>
      </div>
      ${summaryHtml ? `<div class="summary">${summaryHtml}</div>` : ''}
      <table>
        <thead><tr>${headers.map(h => `<th>${h}</th>`).join('')}</tr></thead>
        <tbody>
          ${rows.length ? rows.map(r => `<tr>${r.map(c => `<td>${c ?? '—'}</td>`).join('')}</tr>`).join('') : `<tr><td colspan="${headers.length}" style="text-align:center">لا توجد بيانات</td></tr>`}
        </tbody>
      </table>
      <script>window.onload = function() { window.print(); }</script>
    </body>
    </html>
  `)
  w.document.close()
}

export default function ReportsPage() {
  const [loading, setLoading] = useState('')
  const [employees, setEmployees] = useState([])
  const [attFilter, setAttFilter] = useState({ employeeId: '', dateFrom: '', dateTo: '' })

  useEffect(() => {
    employeesAPI.getAll({ limit: 500 }).then(res => {
      setEmployees(res.data?.data || res.data?.employees || [])
    }).catch(() => {})
  }, [])

  const handleReport = async (key) => {
    setLoading(key)
    try {
      if (key === 'employees') {
        const { data } = await reportsAPI.employees()
        const list = data.employees || []
        openPdfWindow(
          'تقرير الموظفين الشامل',
          `إجمالي الموظفين: <strong>${list.length}</strong>`,
          ['الكود', 'الاسم', 'القسم', 'الموقع', 'التصنيف', 'الحالة', 'تاريخ التعيين'],
          list.map(e => [
            e.employeeId,
            `${e.firstName} ${e.lastName}`,
            e.department?.name || '—',
            e.workLocation || '—',
            e.collarType === 'blue_collar' ? 'بلو كولر' : 'وايت كولر',
            e.status,
            e.hireDate ? new Date(e.hireDate).toLocaleDateString('ar-EG') : '—',
          ])
        )
      } else if (key === 'attendance') {
        const { data } = await reportsAPI.attendance(attFilter)
        const list = data.records || []
        const empObj = employees.find(e => e._id === attFilter.employeeId)
        const title = empObj ? `تقرير حضور: ${empObj.firstName} ${empObj.lastName}` : 'تقرير الحضور والانصراف'
        openPdfWindow(
          title,
          `إجمالي السجلات: <strong>${list.length}</strong>${attFilter.dateFrom ? ` | من: <strong>${attFilter.dateFrom}</strong>` : ''}${attFilter.dateTo ? ` | إلى: <strong>${attFilter.dateTo}</strong>` : ''}`,
          ['الموظف', 'التاريخ', 'الحضور', 'الانصراف', 'دقائق التأخير', 'الحالة'],
          list.map(r => [
            r.employee ? `${r.employee.firstName} ${r.employee.lastName} (${r.employee.employeeId})` : '—',
            r.date ? new Date(r.date).toLocaleDateString('ar-EG', { timeZone: 'Africa/Cairo' }) : '—',
            r.checkIn ? new Date(r.checkIn).toLocaleTimeString('ar-EG', { timeZone: 'Africa/Cairo', hour: '2-digit', minute: '2-digit', hour12: true }) : '—',
            r.checkOut ? new Date(r.checkOut).toLocaleTimeString('ar-EG', { timeZone: 'Africa/Cairo', hour: '2-digit', minute: '2-digit', hour12: true }) : '—',
            r.lateMinutes || 0,
            r.status,
          ])
        )
      } else if (key === 'payroll') {
        const { data } = await reportsAPI.payroll()
        const list = data.payrolls || []
        openPdfWindow(
          'تقرير الرواتب والمكافآت والجزاءات',
          `إجمالي السجلات: <strong>${list.length}</strong>`,
          ['الموظف', 'الشهر/السنة', 'الأساسي', 'المكافآت والبونص', 'الخصومات والجزاءات', 'الصافي', 'الحالة'],
          list.map(p => [
            p.employee ? `${p.employee.firstName} ${p.employee.lastName}` : '—',
            `${p.month}/${p.year}`,
            `${(p.basicSalary || 0).toLocaleString()} ج.م`,
            `+${((p.rewards || 0) + (p.bonus || 0) + (p.annualProfitShare || 0)).toLocaleString()} ج.م`,
            `-${(p.totalDeductions || 0).toLocaleString()} ج.م`,
            `${(p.netSalary || 0).toLocaleString()} ج.م`,
            p.status,
          ])
        )
      } else if (key === 'leaves') {
        const { data } = await reportsAPI.leaves()
        const list = data.leaves || []
        openPdfWindow(
          'تقرير الإجازات',
          `إجمالي الطلبات: <strong>${list.length}</strong>`,
          ['الموظف', 'النوع', 'من', 'إلى', 'الأيام', 'الحالة'],
          list.map(l => [
            l.employee ? `${l.employee.firstName} ${l.employee.lastName}` : '—',
            l.type,
            l.startDate ? new Date(l.startDate).toLocaleDateString('ar-EG') : '—',
            l.endDate ? new Date(l.endDate).toLocaleDateString('ar-EG') : '—',
            l.days || '—',
            l.status,
          ])
        )
      } else if (key === 'turnover') {
        const { data } = await reportsAPI.turnover()
        const { overall, white, blue, employees } = data
        openPdfWindow(
          'تقرير معدل دوران الموظفين (Turnover)',
          `الإجمالي: <strong>${overall.rate}%</strong> (${overall.left} من ${overall.total}) &nbsp;|&nbsp; وايت كولر: <strong>${white.rate}%</strong> (${white.left}/${white.total}) &nbsp;|&nbsp; بلو كولر: <strong>${blue.rate}%</strong> (${blue.left}/${blue.total})`,
          ['الاسم', 'التصنيف', 'الموقع', 'الحالة', 'تاريخ التعيين', 'تاريخ ترك العمل', 'سبب ترك العمل'],
          (employees || []).map(e => [
            `${e.firstName} ${e.lastName}`,
            e.collarType === 'blue_collar' ? 'بلو كولر' : 'وايت كولر',
            e.workLocation || '—',
            e.status,
            e.hireDate ? new Date(e.hireDate).toLocaleDateString('ar-EG') : '—',
            e.terminationDate ? new Date(e.terminationDate).toLocaleDateString('ar-EG') : '—',
            e.terminationReason || '—',
          ])
        )
      }
    } catch {
      toast.error('فشل تحميل التقرير')
    } finally {
      setLoading('')
    }
  }

  const cards = [
    { key: 'employees', title: 'تقرير الموظفين الشامل', desc: 'بيانات الموظفين، الأقسام، المواقع، التصنيف، والحالة', icon: 'bi-people-fill', color: 'primary' },
    { key: 'attendance', title: 'تقرير الحضور والانصراف', desc: 'سجلات الحضور والانصراف اليومية والتأخيرات', icon: 'bi-calendar-check', color: 'success' },
    { key: 'payroll', title: 'تقرير الرواتب والمكافآت', desc: 'الأساسي، البدلات، المكافآت، البونص، والجزاءات', icon: 'bi-cash-stack', color: 'info' },
    { key: 'leaves', title: 'تقرير الإجازات', desc: 'جميع طلبات الإجازات وحالتها وعدد الأيام', icon: 'bi-calendar2-week', color: 'warning' },
    { key: 'turnover', title: 'تقرير التيرن أوفر (Turnover)', desc: 'معدل الدوران الإجمالي، وايت كولر، بلو كولر، وأسباب ترك العمل', icon: 'bi-arrow-repeat', color: 'danger' },
  ]

  return (
    <div>
      <div className="erp-page-header">
        <div>
          <h1 className="erp-page-title">مركز التقارير (PDF)</h1>
          <div className="erp-breadcrumb">استخراج وطباعة جميع تقارير النظام بصيغة PDF منظمة</div>
        </div>
      </div>

      <div className="erp-card p-3 mb-4">
        <h6 className="fw-700 mb-2"><i className="bi bi-funnel me-2 text-primary" />فلتر تقرير الحضور والانصراف (PDF)</h6>
        <div className="row g-2">
          <div className="col-md-4">
            <select className="form-select form-select-sm" value={attFilter.employeeId} onChange={e => setAttFilter(p => ({ ...p, employeeId: e.target.value }))}>
              <option value="">كل الموظفين</option>
              {employees.map(emp => (
                <option key={emp._id} value={emp._id}>{emp.firstName} {emp.lastName} ({emp.employeeId})</option>
              ))}
            </select>
          </div>
          <div className="col-md-4">
            <input type="date" className="form-control form-control-sm" value={attFilter.dateFrom} onChange={e => setAttFilter(p => ({ ...p, dateFrom: e.target.value }))} title="من تاريخ" />
          </div>
          <div className="col-md-4">
            <input type="date" className="form-control form-control-sm" value={attFilter.dateTo} onChange={e => setAttFilter(p => ({ ...p, dateTo: e.target.value }))} title="إلى تاريخ" />
          </div>
        </div>
      </div>

      <div className="row g-3">
        {cards.map(c => (
          <div key={c.key} className="col-md-6 col-lg-4">
            <div className="erp-card p-4 h-100 d-flex flex-column justify-content-between">
              <div>
                <div className={`fs-2 text-${c.color} mb-2`}><i className={`bi ${c.icon}`} /></div>
                <h5 className="fw-700 mb-1">{c.title}</h5>
                <p className="text-muted" style={{ fontSize: 13 }}>{c.desc}</p>
              </div>
              <button className={`btn btn-${c.color} w-100 mt-3`} disabled={loading === c.key} onClick={() => handleReport(c.key)}>
                {loading === c.key ? <span className="spinner-border spinner-border-sm me-2" /> : <i className="bi bi-file-earmark-pdf me-2" />}
                تحميل / طباعة PDF
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
