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
  const [editingPay, setEditingPay] = useState(null)
  const [adjForm, setAdjForm] = useState({ type: 'rewards', amount: '', reason: '' })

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

  const printPayslip = (pay) => {
    const baseAllowances = (pay.housingAllowance || 0) + (pay.transportAllowance || 0) + (pay.otherAllowances || 0) + (pay.overtimeBonus || 0) + (pay.commission || 0)
    const otherDed = (pay.lateDeduction || 0) + (pay.absenceDeduction || 0) + (pay.insurance || 0) + (pay.tax || 0) + (pay.loans || 0) + (pay.otherDeductions || 0)
    const adjRows = (pay.adjustments || []).map(a => `
      <tr>
        <td>${a.type === 'rewards' ? 'مكافآت' : a.type === 'bonus' ? 'بونص' : a.type === 'annualProfitShare' ? 'أرباح سنوية' : a.type === 'penalties' ? 'جزاءات' : 'خصومات'} (${a.reason || '—'})</td>
        <td>${a.type === 'penalties' || a.type === 'otherDeductions' ? '-' : '+'}${(a.amount || 0).toLocaleString()}</td>
      </tr>
    `).join('')
    const w = window.open('', '_blank', 'width=800,height=650')
    w.document.write(`
      <html dir="rtl" lang="ar">
      <head>
        <title>قسيمة راتب - ${pay.employee?.firstName || ''} ${pay.employee?.lastName || ''}</title>
        <style>
          body { font-family: Tahoma, Arial, sans-serif; padding: 30px; color: #1e293b; }
          .header { text-align: center; border-bottom: 2px solid #0f172a; padding-bottom: 12px; margin-bottom: 20px; }
          .header h2 { margin: 0; color: #0f172a; }
          .info { display: flex; justify-content: space-between; margin-bottom: 20px; font-size: 14px; }
          table { width: 100%; border-collapse: collapse; margin-bottom: 20px; }
          th, td { border: 1px solid #cbd5e1; padding: 10px; text-align: right; }
          th { background: #f8fafc; }
          .net { font-size: 18px; font-weight: bold; background: #eff6ff; color: #1d4ed8; }
          .footer { margin-top: 40px; display: flex; justify-content: space-between; font-size: 13px; }
          @media print { button { display: none; } }
        </style>
      </head>
      <body>
        <div class="header">
          <h2>JK FACILITIES HR</h2>
          <p style="margin:5px 0 0">قسيمة راتب شهرية (Payslip) — ${month} / ${year}</p>
        </div>
        <div class="info">
          <div><strong>اسم الموظف:</strong> ${pay.employee?.firstName || ''} ${pay.employee?.lastName || ''}</div>
          <div><strong>القسم:</strong> ${pay.employee?.department?.name || '—'}</div>
          <div><strong>تاريخ الإصدار:</strong> ${new Date().toLocaleDateString('ar-EG')}</div>
        </div>
        <table>
          <thead><tr><th>البند</th><th>المبلغ (ج.م)</th></tr></thead>
          <tbody>
            <tr><td>الراتب الأساسي</td><td>${(pay.basicSalary || 0).toLocaleString()}</td></tr>
            <tr><td>البدلات</td><td>+${baseAllowances.toLocaleString()}</td></tr>
            <tr><td>المكافآت</td><td>+${(pay.rewards || 0).toLocaleString()}</td></tr>
            <tr><td>البونص</td><td>+${(pay.bonus || 0).toLocaleString()}</td></tr>
            <tr><td>الأرباح السنوية</td><td>+${(pay.annualProfitShare || 0).toLocaleString()}</td></tr>
            <tr><td>الجزاءات</td><td>-${(pay.penalties || 0).toLocaleString()}</td></tr>
            <tr><td>الخصومات الأخرى</td><td>-${otherDed.toLocaleString()}</td></tr>
            ${adjRows}
            <tr class="net"><td>صافي الراتب المستحق</td><td>${(pay.netSalary || 0).toLocaleString()} ج.م</td></tr>
          </tbody>
        </table>
        <div class="footer">
          <div>توقيع الموظف: ............................</div>
          <div>اعتماد الموارد البشرية: ............................</div>
        </div>
        <script>window.onload = function() { window.print(); }</script>
      </body>
      </html>
    `)
    w.document.close()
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

        {editingPay && (
          <form className="p-3 mb-3 border rounded bg-light" onSubmit={async (e) => {
            e.preventDefault()
            if (!adjForm.amount || Number(adjForm.amount) <= 0) return toast.error('أدخل المبلغ')
            try {
              await payrollAPI.update(editingPay._id, { adjustment: adjForm })
              toast.success('تم إضافة البند بنجاح')
              setEditingPay(null)
              setAdjForm({ type: 'rewards', amount: '', reason: '' })
              fetchData()
            } catch {
              toast.error('فشل الحفظ')
            }
          }}>
            <div className="d-flex justify-content-between align-items-center mb-2">
              <h6 className="fw-700 mb-0">إضافة بند لـ: {editingPay.employee?.firstName} {editingPay.employee?.lastName}</h6>
              <button type="button" className="btn btn-sm btn-close" onClick={() => setEditingPay(null)} />
            </div>
            <div className="row g-2">
              <div className="col-md-3">
                <label className="form-label" style={{ fontSize: 12 }}>النوع *</label>
                <select className="form-select form-select-sm" value={adjForm.type} onChange={e => setAdjForm(p => ({ ...p, type: e.target.value }))}>
                  <option value="rewards">مكافآت</option>
                  <option value="bonus">بونص</option>
                  <option value="annualProfitShare">أرباح سنوية</option>
                  <option value="penalties">جزاءات</option>
                  <option value="otherDeductions">خصومات</option>
                </select>
              </div>
              <div className="col-md-2">
                <label className="form-label" style={{ fontSize: 12 }}>المبلغ (ج.م) *</label>
                <input type="number" className="form-control form-control-sm" min="1" value={adjForm.amount} onChange={e => setAdjForm(p => ({ ...p, amount: e.target.value }))} required />
              </div>
              <div className="col-md-5">
                <label className="form-label" style={{ fontSize: 12 }}>السبب *</label>
                <input type="text" className="form-control form-control-sm" placeholder="اكتب سبب البند..." value={adjForm.reason} onChange={e => setAdjForm(p => ({ ...p, reason: e.target.value }))} required />
              </div>
              <div className="col-md-2 d-flex align-items-end">
                <button type="submit" className="btn btn-primary btn-sm w-100">إضافة</button>
              </div>
            </div>
            {editingPay.adjustments?.length > 0 && (
              <div className="mt-2 pt-2 border-top" style={{ fontSize: 12 }}>
                <strong>البنود المضافة:</strong>{' '}
                {editingPay.adjustments.map((a, i) => (
                  <span key={i} className="badge bg-secondary me-1">
                    {a.type === 'rewards' ? 'مكافآت' : a.type === 'bonus' ? 'بونص' : a.type === 'annualProfitShare' ? 'أرباح سنوية' : a.type === 'penalties' ? 'جزاءات' : 'خصومات'}: {a.amount} ج.م ({a.reason})
                  </span>
                ))}
              </div>
            )}
          </form>
        )}

        <div className="table-responsive">
          <table className="erp-table">
            <thead>
              <tr>
                <th>الموظف</th>
                <th>الراتب الأساسي</th>
                <th>البدلات</th>
                <th>المكافآت والبونص</th>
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
                    <td className="text-success">+{((pay.housingAllowance || 0) + (pay.transportAllowance || 0) + (pay.otherAllowances || 0) + (pay.overtimeBonus || 0) + (pay.commission || 0)).toLocaleString()} ج.م</td>
                    <td className="text-success">+{((pay.rewards || 0) + (pay.bonus || 0) + (pay.annualProfitShare || 0)).toLocaleString()} ج.م</td>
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
                          <button className="btn btn-sm btn-outline-warning me-1" onClick={() => {
                            setEditingPay(pay)
                            setAdjForm({
                              rewards: pay.rewards || 0,
                              bonus: pay.bonus || 0,
                              annualProfitShare: pay.annualProfitShare || 0,
                              penalties: pay.penalties || 0,
                              otherDeductions: pay.otherDeductions || 0,
                            })
                          }} title="تعديل الجزاءات والمكافآت والبونص">
                            <i className="bi bi-sliders" />
                          </button>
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
                      <button className="btn btn-sm btn-outline-secondary" onClick={() => printPayslip(pay)} title="طباعة قسيمة الراتب (Payslip)">
                        <i className="bi bi-printer me-1" />Payslip
                      </button>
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
