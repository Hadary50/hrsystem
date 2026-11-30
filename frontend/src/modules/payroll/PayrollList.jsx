import React, { useState, useEffect } from 'react'
import { payrollAPI } from '../../api/payroll.api'
import toast from 'react-hot-toast'
import { useAuth } from '../../context/AuthContext'

export default function PayrollList() {
  const { hasRole } = useAuth()
  const canEdit = hasRole('super_admin', 'admin', 'hr', 'accountant')
  const [payrolls, setPayrolls] = useState([])
  const [loading, setLoading] = useState(true)
  const [generating, setGenerating] = useState(false)
  const [month, setMonth] = useState(new Date().getMonth() + 1)
  const [year, setYear] = useState(new Date().getFullYear())

  const fetchData = async () => {
    setLoading(true)
    try {
      const { data } = await payrollAPI.getAll({ month, year, limit: 100 })
      setPayrolls(data.data || [])
    } catch {
      toast.error('فشل جلب مسير الرواتب')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { fetchData() }, [month, year])

  const handleGenerate = async () => {
    setGenerating(true)
    try {
      const res = await payrollAPI.generate({ month, year })
      toast.success(res.data.message || 'تم توليد الرواتب بنجاح')
      fetchData()
    } catch (err) {
      toast.error(err.response?.data?.message || 'فشل توليد الرواتب')
    } finally {
      setGenerating(false)
    }
  }

  const updateStatus = async (id, status) => {
    try {
      await payrollAPI.updateStatus(id, { status })
      toast.success('تم تحديث حالة الراتب')
      fetchData()
    } catch {
      toast.error('فشل التحديث')
    }
  }

  return (
    <div>
      <div className="erp-page-header">
        <div>
          <h1 className="erp-page-title">مسير الرواتب</h1>
          <div className="erp-breadcrumb">إصدار واعتماد رواتب الموظفين</div>
        </div>
        <div className="d-flex gap-2">
          {canEdit && (
            <>
              <button className="btn btn-outline-danger" onClick={async () => {
                if(!window.confirm('هل تريد تقفيل الشهر وصرف جميع الرواتب المعتمدة؟')) return;
                const approved = payrolls.filter(p => p.status === 'approved');
                if(approved.length === 0) return toast.error('لا يوجد رواتب معتمدة لصرفها');
                setLoading(true);
                let errors = 0;
                for(const p of approved) {
                  try { 
                    await payrollAPI.updateStatus(p._id, { status: 'paid' }) 
                  } catch(e) {
                    errors++;
                  }
                }
                fetchData();
                if (errors > 0) {
                  toast.error(`حدث خطأ أثناء صرف ${errors} راتب`);
                } else {
                  toast.success('تم تقفيل الشهر وصرف الرواتب بنجاح');
                }
              }}>
                <i className="bi bi-wallet2 me-2" /> تقفيل الشهر (صرف الكل)
              </button>
              <button className="btn btn-primary" onClick={handleGenerate} disabled={generating}>
                {generating ? <span className="spinner-border spinner-border-sm me-2" /> : <i className="bi bi-gear-fill me-2" />}
                توليد رواتب الشهر المحدد
              </button>
            </>
          )}
        </div>
      </div>

      <div className="erp-card p-0 mb-4">
        <div className="p-3 border-bottom" style={{ borderColor: 'var(--border)' }}>
          <div className="row g-2">
            <div className="col-md-2">
              <select className="form-select" value={month} onChange={e => setMonth(Number(e.target.value))}>
                {Array.from({ length: 12 }, (_, i) => <option key={i + 1} value={i + 1}>شهر {i + 1}</option>)}
              </select>
            </div>
            <div className="col-md-2">
              <select className="form-select" value={year} onChange={e => setYear(Number(e.target.value))}>
                {[2024, 2025, 2026].map(y => <option key={y} value={y}>{y}</option>)}
              </select>
            </div>
          </div>
        </div>

        <div className="table-responsive">
          <table className="erp-table">
            <thead>
              <tr>
                <th>الموظف</th>
                <th>الراتب الأساسي</th>
                <th>البدلات</th>
                <th>الخصومات</th>
                <th>صافي الراتب</th>
                <th>الحالة</th>
                <th className="text-end">الإجراءات</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan="7" className="text-center py-5"><div className="spinner-border text-primary" /></td></tr>
              ) : payrolls.length === 0 ? (
                <tr><td colSpan="7"><div className="erp-empty"><i className="bi bi-cash-coin" style={{ fontSize: 32, opacity: 0.3 }} /><br />لا توجد رواتب مولدة لهذا الشهر</div></td></tr>
              ) : (
                payrolls.map(pay => (
                  <tr key={pay._id}>
                    <td>
                      <div className="fw-600">{pay.employee?.firstName} {pay.employee?.lastName}</div>
                      <div className="text-muted" style={{ fontSize: 12 }}>{pay.employee?.department?.name || '—'}</div>
                    </td>
                    <td>{(pay.basicSalary || 0).toLocaleString()} ج.م</td>
                    <td className="text-success">+{((pay.totalEarnings || 0) - (pay.basicSalary || 0)).toLocaleString()} ج.م</td>
                    <td className="text-danger">-{(pay.totalDeductions || 0).toLocaleString()} ج.م</td>
                    <td className="fw-bold text-primary" style={{ fontSize: 16 }}>{(pay.netSalary || 0).toLocaleString()} ج.م</td>
                    <td>
                      {pay.status === 'draft' && <span className="badge bg-secondary">مسودة</span>}
                      {pay.status === 'approved' && <span className="badge bg-success">معتمد</span>}
                      {pay.status === 'paid' && <span className="badge bg-info">مدفوع</span>}
                    </td>
                    <td className="text-end">
                      {pay.status === 'draft' && canEdit && (
                        <>
                          <button className="btn btn-sm btn-outline-success me-1" onClick={() => updateStatus(pay._id, 'approved')} title="اعتماد">
                            <i className="bi bi-check-lg" />
                          </button>
                          <button className="btn btn-sm btn-outline-danger me-1" onClick={async () => {
                            if(window.confirm('هل تريد حذف المسودة؟')) {
                              try { await payrollAPI.delete(pay._id); fetchData(); } catch { toast.error('فشل الحذف') }
                            }
                          }} title="حذف">
                            <i className="bi bi-trash" />
                          </button>
                        </>
                      )}
                      {pay.status === 'approved' && canEdit && (
                        <button className="btn btn-sm btn-outline-primary me-1" onClick={() => updateStatus(pay._id, 'paid')} title="صرف">
                          <i className="bi bi-cash me-1" />صرف
                        </button>
                      )}
                      {pay.payslipUrl && (
                        <a href={`${import.meta.env.VITE_API_URL?.replace('/api', '') || 'http://localhost:5000'}/${pay.payslipUrl}`} target="_blank" rel="noreferrer" className="btn btn-sm btn-outline-info" title="تحميل قسيمة الراتب">
                          <i className="bi bi-file-earmark-pdf" />
                        </a>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
