import React, { useState, useEffect } from 'react'
import { performanceAPI } from '../../api/performance.api'
import toast from 'react-hot-toast'
import { useAuth } from '../../context/AuthContext'

export default function PerformanceDashboard() {
  const { hasRole } = useAuth()
  const canEdit = hasRole('super_admin', 'admin', 'hr', 'manager')
  const [goals, setGoals] = useState([])
  const [evals, setEvals] = useState([])
  const [loading, setLoading] = useState(true)

  // Modals state
  const [showGoalModal, setShowGoalModal] = useState(false)
  const [showEvalModal, setShowEvalModal] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const [newGoal, setNewGoal] = useState({ employee: '', title: '', description: '', targetDate: '' })
  const [newEval, setNewEval] = useState({ employee: '', month: new Date().getMonth() + 1, year: new Date().getFullYear(), overallScore: 5, comments: '' })

  const fetchData = async () => {
    try {
      const [gRes, eRes] = await Promise.all([performanceAPI.getGoals(), performanceAPI.getEvaluations()])
      setGoals(gRes.data.goals || [])
      setEvals(eRes.data.evaluations || [])
    } catch {
      toast.error('فشل جلب بيانات الأداء')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { fetchData() }, [])

  const handleCreateGoal = async (e) => {
    e.preventDefault()
    setIsSubmitting(true)
    try {
      await performanceAPI.createGoal(newGoal)
      toast.success('تم إضافة الهدف بنجاح')
      setShowGoalModal(false)
      fetchData()
    } catch (err) {
      toast.error(err.response?.data?.message || 'فشل إضافة الهدف')
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleCreateEval = async (e) => {
    e.preventDefault()
    setIsSubmitting(true)
    try {
      await performanceAPI.createEvaluation(newEval)
      toast.success('تم إضافة التقييم بنجاح')
      setShowEvalModal(false)
      fetchData()
    } catch (err) {
      toast.error(err.response?.data?.message || 'فشل إضافة التقييم')
    } finally {
      setIsSubmitting(false)
    }
  }

  const updateGoalProgress = async (id, progress) => {
    try {
      await performanceAPI.updateGoalProgress(id, { progress: Number(progress) })
      toast.success('تم تحديث نسبة الإنجاز')
      fetchData()
    } catch {
      toast.error('فشل التحديث')
    }
  }

  return (
    <div>
      <div className="erp-page-header">
        <div>
          <h1 className="erp-page-title">تقييم الأداء</h1>
          <div className="erp-breadcrumb">متابعة أهداف وتقييمات الموظفين</div>
        </div>
        <div className="d-flex gap-2">
          {canEdit && (
            <>
              <button className="btn btn-outline-primary" onClick={() => setShowGoalModal(true)}>
                <i className="bi bi-plus-lg me-2" /> إضافة هدف
              </button>
              <button className="btn btn-primary" onClick={() => setShowEvalModal(true)}>
                <i className="bi bi-star-fill me-2" /> تقييم موظف
              </button>
            </>
          )}
        </div>
      </div>

      {loading ? (
        <div className="text-center py-5"><div className="spinner-border text-primary" /></div>
      ) : (
        <div className="row g-4">
          <div className="col-lg-6">
            <div className="erp-card p-0 h-100">
              <div className="p-3 border-bottom" style={{ borderColor: 'var(--border)' }}>
                <h6 className="fw-bold m-0"><i className="bi bi-bullseye me-2 text-danger" />أهداف الموظفين</h6>
              </div>
              <div className="p-3">
                {goals.length === 0 ? (
                  <div className="text-muted text-center py-4">لا توجد أهداف محددة حالياً</div>
                ) : (
                  goals.map(g => (
                    <div key={g._id} className="mb-3 border rounded p-3" style={{ borderColor: 'var(--border)' }}>
                      <div className="fw-bold mb-1">{g.title}</div>
                      <div className="text-muted mb-2" style={{ fontSize: 12 }}>{g.employee?.firstName} {g.employee?.lastName}</div>
                      <div className="d-flex align-items-center gap-2 mb-1">
                        <div className="progress flex-grow-1" style={{ height: 6 }}>
                          <div className="progress-bar bg-success" style={{ width: `${g.progress}%` }}></div>
                        </div>
                        <span className="text-success fw-bold" style={{ fontSize: 12, minWidth: '40px' }}>{g.progress}%</span>
                      </div>
                      {canEdit && (
                        <div className="mt-2 d-flex gap-1 align-items-center">
                          <input type="range" className="form-range flex-grow-1" min="0" max="100" defaultValue={g.progress} 
                            onMouseUp={(e) => updateGoalProgress(g._id, e.target.value)} 
                            onTouchEnd={(e) => updateGoalProgress(g._id, e.target.value)} />
                        </div>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>

          <div className="col-lg-6">
            <div className="erp-card p-0 h-100">
              <div className="p-3 border-bottom" style={{ borderColor: 'var(--border)' }}>
                <h6 className="fw-bold m-0"><i className="bi bi-star-fill me-2 text-warning" />التقييمات الأخيرة</h6>
              </div>
              <div className="p-3">
                {evals.length === 0 ? (
                  <div className="text-muted text-center py-4">لا توجد تقييمات بعد</div>
                ) : (
                  evals.map(e => (
                    <div key={e._id} className="mb-3 border rounded p-3 d-flex justify-content-between align-items-center" style={{ borderColor: 'var(--border)' }}>
                      <div>
                        <div className="fw-bold">{e.employee?.firstName} {e.employee?.lastName}</div>
                        <div className="text-muted" style={{ fontSize: 12 }}>شهر {e.month}/{e.year}</div>
                      </div>
                      <div className="text-center">
                        <div style={{ fontSize: 28, fontWeight: 800 }} className="text-primary">
                          {(e.overallScore || 0).toFixed(1)}<span className="text-muted" style={{ fontSize: 14 }}>/5</span>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Add Goal Modal */}
      {showGoalModal && (
        <div className="modal fade show" style={{ display: 'block', backgroundColor: 'rgba(0,0,0,0.5)' }} tabIndex="-1">
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content">
              <div className="modal-header border-bottom-0">
                <h5 className="modal-title fw-bold">إضافة هدف جديد</h5>
                <button type="button" className="btn-close" onClick={() => setShowGoalModal(false)}></button>
              </div>
              <div className="modal-body">
                <form onSubmit={handleCreateGoal}>
                  <div className="mb-3">
                    <label className="form-label">الموظف (ID)</label>
                    <input type="text" className="form-control" required placeholder="معرف الموظف" value={newGoal.employee} onChange={e => setNewGoal({...newGoal, employee: e.target.value})} />
                  </div>
                  <div className="mb-3">
                    <label className="form-label">عنوان الهدف</label>
                    <input type="text" className="form-control" required value={newGoal.title} onChange={e => setNewGoal({...newGoal, title: e.target.value})} />
                  </div>
                  <div className="mb-3">
                    <label className="form-label">الوصف</label>
                    <textarea className="form-control" rows="2" value={newGoal.description} onChange={e => setNewGoal({...newGoal, description: e.target.value})}></textarea>
                  </div>
                  <div className="mb-4">
                    <label className="form-label">تاريخ الإنجاز المستهدف</label>
                    <input type="date" className="form-control" value={newGoal.targetDate} onChange={e => setNewGoal({...newGoal, targetDate: e.target.value})} />
                  </div>
                  <div className="d-flex justify-content-end gap-2">
                    <button type="button" className="btn btn-light" onClick={() => setShowGoalModal(false)}>إلغاء</button>
                    <button type="submit" className="btn btn-primary" disabled={isSubmitting}>حفظ</button>
                  </div>
                </form>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Add Evaluation Modal */}
      {showEvalModal && (
        <div className="modal fade show" style={{ display: 'block', backgroundColor: 'rgba(0,0,0,0.5)' }} tabIndex="-1">
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content">
              <div className="modal-header border-bottom-0">
                <h5 className="modal-title fw-bold">تقييم موظف</h5>
                <button type="button" className="btn-close" onClick={() => setShowEvalModal(false)}></button>
              </div>
              <div className="modal-body">
                <form onSubmit={handleCreateEval}>
                  <div className="mb-3">
                    <label className="form-label">الموظف (ID)</label>
                    <input type="text" className="form-control" required placeholder="معرف الموظف" value={newEval.employee} onChange={e => setNewEval({...newEval, employee: e.target.value})} />
                  </div>
                  <div className="row g-2 mb-3">
                    <div className="col-6">
                      <label className="form-label">الشهر</label>
                      <select className="form-select" value={newEval.month} onChange={e => setNewEval({...newEval, month: Number(e.target.value)})}>
                        {Array.from({length: 12}, (_,i) => <option key={i+1} value={i+1}>{i+1}</option>)}
                      </select>
                    </div>
                    <div className="col-6">
                      <label className="form-label">السنة</label>
                      <select className="form-select" value={newEval.year} onChange={e => setNewEval({...newEval, year: Number(e.target.value)})}>
                        {[2024, 2025, 2026].map(y => <option key={y} value={y}>{y}</option>)}
                      </select>
                    </div>
                  </div>
                  <div className="mb-3">
                    <label className="form-label">التقييم العام (من 5)</label>
                    <input type="number" step="0.1" min="1" max="5" className="form-control" required value={newEval.overallScore} onChange={e => setNewEval({...newEval, overallScore: Number(e.target.value)})} />
                  </div>
                  <div className="mb-4">
                    <label className="form-label">ملاحظات</label>
                    <textarea className="form-control" rows="3" value={newEval.comments} onChange={e => setNewEval({...newEval, comments: e.target.value})}></textarea>
                  </div>
                  <div className="d-flex justify-content-end gap-2">
                    <button type="button" className="btn btn-light" onClick={() => setShowEvalModal(false)}>إلغاء</button>
                    <button type="submit" className="btn btn-primary" disabled={isSubmitting}>حفظ التقييم</button>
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
