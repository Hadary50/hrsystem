import React, { useEffect, useState } from 'react'
import { Line, Bar, Doughnut } from 'react-chartjs-2'
import { Chart as ChartJS, CategoryScale, LinearScale, PointElement, LineElement, BarElement, ArcElement, Title, Tooltip, Legend, Filler } from 'chart.js'
import { dashboardAPI } from '../../api/attendance.api'
import { employeesAPI } from '../../api/employees.api'
import toast from 'react-hot-toast'
import { useAuth } from '../../context/AuthContext'

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, BarElement, ArcElement, Title, Tooltip, Legend, Filler)

const StatCard = ({ icon, label, value, color, change, changeType }) => (
  <div className="erp-stat-card animate-fade-up">
    <div className="erp-stat-icon" style={{ background: `${color}20`, color }}><i className={`bi ${icon}`} /></div>
    <div className="flex-grow-1">
      <div className="erp-stat-value" style={{ color }}>{value ?? <span className="erp-skeleton d-inline-block" style={{ width: 60, height: 28 }} />}</div>
      <div className="erp-stat-label">{label}</div>
      {change !== undefined && (
        <div className={`erp-stat-change ${changeType === 'up' ? 'text-success' : 'text-danger'}`}>
          <i className={`bi ${changeType === 'up' ? 'bi-arrow-up-short' : 'bi-arrow-down-short'}`} />{change}
        </div>
      )}
    </div>
  </div>
)

const chartOptions = (dark) => ({
  responsive: true,
  maintainAspectRatio: false,
  plugins: { legend: { labels: { color: dark ? '#94a3b8' : '#64748b', font: { family: 'Cairo, Inter' } } } },
  scales: {
    x: { grid: { color: dark ? '#1e293b' : '#f1f5f9' }, ticks: { color: dark ? '#94a3b8' : '#64748b' } },
    y: { grid: { color: dark ? '#1e293b' : '#f1f5f9' }, ticks: { color: dark ? '#94a3b8' : '#64748b' } },
  },
})

export default function Dashboard() {
  const { user } = useAuth()
  const [summary, setSummary] = useState(null)
  const [kpis, setKpis] = useState(null)
  const [expiringContracts, setExpiringContracts] = useState([])
  const [turnover, setTurnover] = useState({ total: 0, left: 0, rate: 0, white: { total: 0, left: 0, rate: 0 }, blue: { total: 0, left: 0, rate: 0 }, employees: [] })
  const [loading, setLoading] = useState(true)
  const isDark = document.documentElement.getAttribute('data-theme') === 'dark'

  useEffect(() => {
    const fetch = async () => {
      try {
        const [s, k, empRes] = await Promise.all([
          dashboardAPI.getSummary(),
          dashboardAPI.getKPIs(),
          employeesAPI.getAll({ limit: 1000 }).catch(() => ({ data: { data: [] } })),
        ])
        setSummary(s.data.summary)
        setKpis(k.data.kpis)
        const emps = empRes?.data?.data || empRes?.data?.employees || []
        const now = new Date()
        const in30Days = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000)
        const expiring = emps.filter(e => e.status === 'active' && e.contractEndDate && new Date(e.contractEndDate) <= in30Days)
        setExpiringContracts(expiring)
        if (expiring.length > 0) {
          toast(`تنبيه: يوجد ${expiring.length} موظف عقودهم منتهية أو قريبة من الانتهاء`, { icon: '⚠️', duration: 6000 })
        }

        const isLeft = (e) => e.status === 'inactive' || e.status === 'terminated'
        const calc = (list) => {
          const total = list.length
          const left = list.filter(isLeft).length
          const rate = total > 0 ? ((left / total) * 100).toFixed(1) : '0.0'
          return { total, left, rate }
        }
        const whiteList = emps.filter(e => (e.collarType || 'white_collar') === 'white_collar')
        const blueList = emps.filter(e => e.collarType === 'blue_collar')
        setTurnover({ ...calc(emps), white: calc(whiteList), blue: calc(blueList), employees: emps })
      } catch (err) {
        console.error('Dashboard Error:', err)
        toast.error(err.response?.data?.message || err.message || 'فشل تحميل لوحة التحكم')
      } finally { setLoading(false) }
    }
    fetch()
  }, [])

  const stats = summary ? [
    { icon: 'bi-people-fill', label: 'إجمالي الموظفين', value: summary.employees.total, color: '#6366f1' },
    { icon: 'bi-person-check-fill', label: 'الموظفون النشطون', value: summary.employees.active, color: '#10b981' },
    { icon: 'bi-calendar-check', label: 'حضور اليوم', value: summary.attendance.todayPresent, color: '#3b82f6', change: `${summary.attendance.attendanceRate}%`, changeType: summary.attendance.attendanceRate >= 80 ? 'up' : 'down' },
    { icon: 'bi-calendar-x', label: 'غياب اليوم', value: summary.attendance.todayAbsent, color: '#ef4444' },
  ] : Array(4).fill(null)

  const trendData = summary?.attendanceTrend || []
  const lineData = {
    labels: trendData.map(d => d._id),
    datasets: [
      { label: 'حضور', data: trendData.map(d => d.present), borderColor: '#6366f1', backgroundColor: 'rgba(99,102,241,.1)', fill: true, tension: 0.4 },
      { label: 'غياب', data: trendData.map(d => d.absent), borderColor: '#ef4444', backgroundColor: 'rgba(239,68,68,.1)', fill: true, tension: 0.4 },
    ],
  }

  const deptData = summary?.departmentDistribution || []
  const doughnutData = {
    labels: deptData.map(d => d.name),
    datasets: [{ data: deptData.map(d => d.count), backgroundColor: ['#6366f1','#10b981','#f59e0b','#ef4444','#3b82f6','#8b5cf6','#06b6d4','#84cc16'], borderWidth: 0 }],
  }

  return (
    <div>
      {/* Header */}
      <div className="erp-page-header d-flex justify-content-between align-items-center flex-wrap gap-2">
        <div>
          <h1 className="erp-page-title">لوحة التحكم 👋</h1>
          <div className="erp-breadcrumb">مرحباً، {user?.name} • {new Date().toLocaleDateString('ar-EG', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</div>
        </div>
        <button className="btn btn-outline-primary btn-sm" onClick={() => {
          const rows = [
            ['تقرير معدل دوران الموظفين (Turnover Report)'],
            ['الإجمالي المعين', turnover.total, 'تاركي العمل', turnover.left, 'نسبة التيرن أوفر %', `${turnover.rate}%`],
            ['وايت كولر (White Collar)', turnover.white.total, 'تاركي العمل', turnover.white.left, 'نسبة التيرن أوفر %', `${turnover.white.rate}%`],
            ['بلو كولر (Blue Collar)', turnover.blue.total, 'تاركي العمل', turnover.blue.left, 'نسبة التيرن أوفر %', `${turnover.blue.rate}%`],
            [],
            ['الاسم', 'التصنيف', 'الموقع', 'الحالة', 'تاريخ التعيين', 'تاريخ ترك العمل', 'سبب ترك العمل'],
            ...turnover.employees.map(e => [
              `${e.firstName} ${e.lastName}`,
              e.collarType === 'blue_collar' ? 'Blue Collar' : 'White Collar',
              e.workLocation || '-',
              e.status,
              e.hireDate ? new Date(e.hireDate).toLocaleDateString('ar-EG') : '-',
              e.terminationDate ? new Date(e.terminationDate).toLocaleDateString('ar-EG') : '-',
              e.terminationReason || '-'
            ])
          ]
          const csv = '\uFEFF' + rows.map(r => r.map(v => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n')
          const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
          const url = URL.createObjectURL(blob)
          const a = document.createElement('a')
          a.href = url
          a.download = `turnover-report-${new Date().toISOString().slice(0, 10)}.csv`
          a.click()
          URL.revokeObjectURL(url)
        }}>
          <i className="bi bi-file-earmark-spreadsheet me-1" />تصدير تقرير التيرن أوفر
        </button>
      </div>

      {/* Turnover Summary */}
      <div className="erp-card p-3 mb-4">
        <div className="d-flex justify-content-between align-items-center mb-2">
          <h6 className="fw-700 mb-0"><i className="bi bi-arrow-repeat me-2 text-danger" />معدل دوران الموظفين (Turnover)</h6>
          <span className="badge bg-danger">{turnover.rate}% إجمالي ({turnover.left} من {turnover.total})</span>
        </div>
        <div className="row g-3 text-center mt-1">
          <div className="col-md-4">
            <div className="p-2 border rounded">
              <div className="text-muted" style={{ fontSize: 12 }}>إجمالي التيرن أوفر</div>
              <div className="fw-800 fs-5 text-danger">{turnover.rate}%</div>
              <div style={{ fontSize: 12 }}>تعيين: {turnover.total} | ترك العمل: {turnover.left}</div>
            </div>
          </div>
          <div className="col-md-4">
            <div className="p-2 border rounded">
              <div className="text-muted" style={{ fontSize: 12 }}>وايت كولر (White Collar)</div>
              <div className="fw-800 fs-5 text-primary">{turnover.white.rate}%</div>
              <div style={{ fontSize: 12 }}>تعيين: {turnover.white.total} | ترك العمل: {turnover.white.left}</div>
            </div>
          </div>
          <div className="col-md-4">
            <div className="p-2 border rounded">
              <div className="text-muted" style={{ fontSize: 12 }}>بلو كولر (Blue Collar)</div>
              <div className="fw-800 fs-5 text-warning">{turnover.blue.rate}%</div>
              <div style={{ fontSize: 12 }}>تعيين: {turnover.blue.total} | ترك العمل: {turnover.blue.left}</div>
            </div>
          </div>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="row g-3 mb-4">
        {stats.map((s, i) => (
          <div key={i} className="col-6 col-lg-3">
            {s ? <StatCard {...s} /> : (
              <div className="erp-stat-card"><div className="erp-skeleton" style={{ width: 56, height: 56, borderRadius: 8 }} /><div><div className="erp-skeleton mb-2" style={{ width: 60, height: 28 }} /><div className="erp-skeleton" style={{ width: 100, height: 14 }} /></div></div>
            )}
          </div>
        ))}
      </div>

      {/* KPI Row */}
      {kpis && (
        <div className="row g-3 mb-4">
          {[
            { icon: 'bi-person-plus', label: 'موظفون جدد هذا الشهر', value: kpis.newEmployeesThisMonth, color: '#10b981' },
            { icon: 'bi-clock-history', label: 'متوسط التأخير (دقيقة)', value: kpis.avgLateMinutes, color: '#f59e0b' },
            { icon: 'bi-hourglass-split', label: 'ساعات العمل الإضافي', value: kpis.totalOvertimeHours, color: '#6366f1' },
          ].map((k, i) => (
            <div key={i} className="col-12 col-md-4">
              <StatCard {...k} />
            </div>
          ))}
        </div>
      )}

      {/* Charts Row */}
      <div className="row g-3 mb-4">
        <div className="col-12 col-lg-8">
          <div className="erp-chart-wrapper">
            <h6 className="fw-700 mb-3" style={{ fontWeight: 700 }}><i className="bi bi-graph-up me-2 text-primary" />اتجاه الحضور (آخر 7 أيام)</h6>
            <div style={{ height: 240 }}>
              {trendData.length > 0 ? <Line data={lineData} options={chartOptions(isDark)} /> : <div className="erp-skeleton w-100 h-100" style={{ borderRadius: 8 }} />}
            </div>
          </div>
        </div>
        <div className="col-12 col-lg-4">
          <div className="erp-chart-wrapper h-100">
            <h6 className="fw-700 mb-3" style={{ fontWeight: 700 }}><i className="bi bi-pie-chart me-2 text-success" />توزيع الموظفين</h6>
            <div style={{ height: 240 }}>
              {deptData.length > 0 ? <Doughnut data={doughnutData} options={{ responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'bottom', labels: { font: { family: 'Cairo' }, color: isDark ? '#94a3b8' : '#64748b', padding: 12, boxWidth: 12 } } } }} /> : <div className="erp-skeleton w-100 h-100" style={{ borderRadius: 8 }} />}
            </div>
          </div>
        </div>
      </div>

      {/* Recent Hires */}
      {summary?.recentHires?.length > 0 && (
        <div className="erp-card p-0 overflow-hidden">
          <div className="p-3 border-bottom d-flex align-items-center justify-content-between" style={{ borderColor: 'var(--border)' }}>
            <h6 className="mb-0 fw-700" style={{ fontWeight: 700 }}><i className="bi bi-person-plus me-2 text-primary" />آخر الموظفين المنضمين</h6>
            <a href="/employees" className="btn btn-sm btn-outline-primary">عرض الكل</a>
          </div>
          <div className="table-responsive">
            <table className="erp-table">
              <thead>
                <tr><th>الموظف</th><th>المسمى الوظيفي</th><th>القسم</th><th>تاريخ الانضمام</th></tr>
              </thead>
              <tbody>
                {summary.recentHires.map(emp => (
                  <tr key={emp._id}>
                    <td>
                      <div className="d-flex align-items-center gap-2">
                        {emp.avatar ? <img src={emp.avatar} className="erp-avatar" alt="" /> : <div className="erp-avatar-placeholder">{emp.firstName?.charAt(0)}</div>}
                        <span className="fw-600">{emp.firstName} {emp.lastName}</span>
                      </div>
                    </td>
                    <td><span className="text-muted">{emp.position}</span></td>
                    <td><span className="erp-badge erp-badge-primary" style={{ background: `${emp.department?.color}20`, color: emp.department?.color }}>{emp.department?.name || '—'}</span></td>
                    <td><span className="text-muted">{new Date(emp.hireDate).toLocaleDateString('ar-EG')}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}
