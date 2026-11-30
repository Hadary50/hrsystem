import React, { useState, useEffect } from 'react'
import { recruitmentAPI } from '../../api/recruitment.api'
import toast from 'react-hot-toast'
import { useAuth } from '../../context/AuthContext'

export default function JobBoard() {
  const { hasRole } = useAuth()
  const canEdit = hasRole('super_admin', 'admin', 'hr')
  const [jobs, setJobs] = useState([])
  const [loading, setLoading] = useState(true)
  
  // Modal states
  const [showAddJobModal, setShowAddJobModal] = useState(false)
  const [newJob, setNewJob] = useState({ title: '', department: '', location: '', type: 'full_time', description: '', requirements: [] })
  const [isSubmitting, setIsSubmitting] = useState(false)

  const fetchData = async () => {
    try {
      const { data } = await recruitmentAPI.getJobs({})
      setJobs(data.jobs || [])
    } catch {
      toast.error('فشل جلب الوظائف')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { fetchData() }, [])

  const handleCreateJob = async (e) => {
    e.preventDefault()
    setIsSubmitting(true)
    try {
      // Requirements string to array
      const jobData = { ...newJob, requirements: typeof newJob.requirements === 'string' ? newJob.requirements.split('\n').filter(r => r.trim() !== '') : newJob.requirements }
      await recruitmentAPI.createJob(jobData)
      toast.success('تمت إضافة الوظيفة بنجاح')
      setShowAddJobModal(false)
      fetchData()
    } catch (err) {
      toast.error(err.response?.data?.message || 'حدث خطأ أثناء إضافة الوظيفة')
    } finally {
      setIsSubmitting(false)
    }
  }

  const toggleJobStatus = async (id, currentStatus) => {
    try {
      const newStatus = currentStatus === 'open' ? 'closed' : 'open'
      await recruitmentAPI.updateJobStatus(id, { status: newStatus })
      toast.success('تم تحديث حالة الوظيفة')
      fetchData()
    } catch {
      toast.error('فشل تحديث الحالة')
    }
  }

  const typeLabels = { full_time: 'دوام كامل', part_time: 'دوام جزئي', contract: 'عقد مؤقت', internship: 'تدريب' }

  return (
    <div>
      <div className="erp-page-header">
        <div>
          <h1 className="erp-page-title">التوظيف</h1>
          <div className="erp-breadcrumb">إدارة الشواغر والمتقدمين للعمل</div>
        </div>
        <div>
          {canEdit && (
            <button className="btn btn-primary" onClick={() => setShowAddJobModal(true)}>
              <i className="bi bi-plus-lg me-2" /> إضافة وظيفة
            </button>
          )}
        </div>
      </div>

      {loading ? (
        <div className="text-center py-5"><div className="spinner-border text-primary" /></div>
      ) : jobs.length === 0 ? (
        <div className="erp-card p-5 text-center text-muted">
          <i className="bi bi-briefcase d-block mb-3" style={{ fontSize: 48, opacity: 0.3 }} />
          <p className="mb-0">لا توجد وظائف شاغرة حالياً</p>
        </div>
      ) : (
        <div className="row g-4">
          {jobs.map(job => (
            <div className="col-12 col-md-6 col-lg-4" key={job._id}>
              <div className="erp-card p-4 h-100">
                <div className="d-flex justify-content-between align-items-start mb-3">
                  <h5 className="fw-bold mb-0">{job.title}</h5>
                  <span 
                    className={`badge ${job.status === 'open' ? 'bg-success' : 'bg-secondary'} ${canEdit ? 'cursor-pointer' : ''}`}
                    onClick={() => canEdit && toggleJobStatus(job._id, job.status)}
                    style={{ cursor: canEdit ? 'pointer' : 'default' }}
                  >
                    {job.status === 'open' ? 'مفتوحة' : 'مغلقة'}
                  </span>
                </div>
                <div className="text-muted mb-3" style={{ fontSize: 13 }}>
                  <div><i className="bi bi-building me-2" />{job.department?.name || '—'}</div>
                  <div className="mt-1"><i className="bi bi-geo-alt me-2" />{job.location || 'غير محدد'}</div>
                  <div className="mt-1"><i className="bi bi-clock me-2" />{typeLabels[job.type] || job.type}</div>
                </div>
                <div className="d-flex justify-content-between align-items-center mt-auto pt-3 border-top" style={{ borderColor: 'var(--border)' }}>
                  <span className="text-primary fw-bold" style={{ fontSize: 14 }}>
                    <i className="bi bi-people-fill me-1" />{job.applicantCount || 0} متقدم
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add Job Modal */}
      {showAddJobModal && (
        <div className="modal fade show" style={{ display: 'block', backgroundColor: 'rgba(0,0,0,0.5)' }} tabIndex="-1">
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content">
              <div className="modal-header border-bottom-0">
                <h5 className="modal-title fw-bold">إضافة وظيفة جديدة</h5>
                <button type="button" className="btn-close" onClick={() => setShowAddJobModal(false)}></button>
              </div>
              <div className="modal-body">
                <form onSubmit={handleCreateJob}>
                  <div className="mb-3">
                    <label className="form-label">المسمى الوظيفي</label>
                    <input type="text" className="form-control" required value={newJob.title} onChange={e => setNewJob({...newJob, title: e.target.value})} />
                  </div>
                  <div className="row g-2 mb-3">
                    <div className="col-6">
                      <label className="form-label">القسم (ID)</label>
                      <input type="text" className="form-control" required placeholder="رقم القسم" value={newJob.department} onChange={e => setNewJob({...newJob, department: e.target.value})} />
                    </div>
                    <div className="col-6">
                      <label className="form-label">نوع العقد</label>
                      <select className="form-select" value={newJob.type} onChange={e => setNewJob({...newJob, type: e.target.value})}>
                        <option value="full_time">دوام كامل</option>
                        <option value="part_time">دوام جزئي</option>
                        <option value="contract">عقد مؤقت</option>
                        <option value="internship">تدريب</option>
                      </select>
                    </div>
                  </div>
                  <div className="mb-3">
                    <label className="form-label">الموقع</label>
                    <input type="text" className="form-control" value={newJob.location} onChange={e => setNewJob({...newJob, location: e.target.value})} />
                  </div>
                  <div className="mb-3">
                    <label className="form-label">الوصف الوظيفي</label>
                    <textarea className="form-control" rows="3" required value={newJob.description} onChange={e => setNewJob({...newJob, description: e.target.value})}></textarea>
                  </div>
                  <div className="mb-4">
                    <label className="form-label">المتطلبات (كل متطلب في سطر)</label>
                    <textarea className="form-control" rows="3" value={newJob.requirements} onChange={e => setNewJob({...newJob, requirements: e.target.value})}></textarea>
                  </div>
                  
                  <div className="d-flex justify-content-end gap-2">
                    <button type="button" className="btn btn-light" onClick={() => setShowAddJobModal(false)}>إلغاء</button>
                    <button type="submit" className="btn btn-primary" disabled={isSubmitting}>
                      {isSubmitting ? 'جاري الإضافة...' : 'حفظ الوظيفة'}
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
