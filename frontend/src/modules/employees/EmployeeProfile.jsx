import React, { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { employeesAPI } from '../../api/employees.api'
import toast from 'react-hot-toast'
import { useAuth } from '../../context/AuthContext'

export default function EmployeeProfile() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { hasRole } = useAuth()
  const canEdit = hasRole('super_admin', 'admin', 'hr')
  const [emp, setEmp] = useState(null)
  const [loading, setLoading] = useState(true)

  // Document upload state
  const [docFile, setDocFile] = useState(null)
  const [docName, setDocName] = useState('')
  const [docType, setDocType] = useState('other')
  const [uploadingDoc, setUploadingDoc] = useState(false)

  const fetch = async () => {
    try {
      const { data } = await employeesAPI.getById(id)
      setEmp(data.employee)
    } catch {
      toast.error('الموظف غير موجود')
      navigate('/employees')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetch()
  }, [id, navigate])

  const handleDocUpload = async (e) => {
    e.preventDefault();
    if (!docFile) return toast.error('يرجى اختيار ملف');
    setUploadingDoc(true);
    try {
      const formData = new FormData();
      formData.append('document', docFile);
      formData.append('name', docName || docFile.name);
      formData.append('type', docType);
      await employeesAPI.uploadDoc(id, formData);
      toast.success('تم رفع المستند بنجاح');
      setDocFile(null);
      setDocName('');
      fetch();
    } catch (err) {
      toast.error(err.response?.data?.message || 'فشل رفع المستند');
    } finally {
      setUploadingDoc(false);
    }
  }

  if (loading) return <div className="text-center py-5"><div className="spinner-border text-primary" /></div>
  if (!emp) return null

  const totalSalary = (emp.salary?.basic || 0) + (emp.salary?.housing || 0) + (emp.salary?.transport || 0) + (emp.salary?.other || 0)

  return (
    <div>
      <div className="erp-page-header">
        <div>
          <h1 className="erp-page-title">الملف الشخصي</h1>
          <div className="erp-breadcrumb">رقم الموظف: {emp.employeeId}</div>
        </div>
        <button className="btn btn-outline-secondary" onClick={() => navigate('/employees')}>
          <i className="bi bi-arrow-right me-2" />العودة
        </button>
      </div>

      <div className="row g-4">
        {/* Sidebar Profile */}
        <div className="col-12 col-md-4 col-lg-3">
          <div className="erp-card text-center p-4 h-100">
            <div className="mb-3">
              {emp.avatar ? (
                <img src={emp.avatar} alt="Avatar" className="rounded-circle border border-4 border-light shadow-sm" style={{ width: 120, height: 120, objectFit: 'cover' }} />
              ) : (
                <div className="rounded-circle bg-primary text-white d-flex align-items-center justify-content-center mx-auto shadow-sm" style={{ width: 120, height: 120, fontSize: 48, fontWeight: 700 }}>
                  {emp.firstName?.charAt(0)}
                </div>
              )}
            </div>
            <h5 className="fw-800 mb-1">{emp.firstName} {emp.lastName}</h5>
            <p className="text-muted mb-3">{emp.position}</p>
            <div className="mb-3">
              <span className="erp-badge" style={{ background: `${emp.department?.color}20`, color: emp.department?.color }}>
                {emp.department?.name || 'بدون قسم'}
              </span>
            </div>
            {canEdit && (
              <button className="btn btn-primary w-100 mt-2" onClick={() => navigate(`/employees/edit/${emp._id}`)}>
                <i className="bi bi-pencil me-2" />تعديل البيانات
              </button>
            )}
          </div>
        </div>

        {/* Main Details */}
        <div className="col-12 col-md-8 col-lg-9">
          <div className="erp-card p-4 h-100">
            <ul className="nav nav-tabs mb-4" style={{ borderColor: 'var(--border)' }}>
              <li className="nav-item"><a className="nav-link active fw-600" href="#"><i className="bi bi-person me-2" />المعلومات الأساسية</a></li>
            </ul>

            <div className="row g-4">
              <div className="col-sm-6 col-lg-4">
                <div className="text-muted mb-1" style={{ fontSize: 12 }}>البريد الإلكتروني</div>
                <div className="fw-600"><i className="bi bi-envelope me-2 text-primary" />{emp.email}</div>
              </div>
              <div className="col-sm-6 col-lg-4">
                <div className="text-muted mb-1" style={{ fontSize: 12 }}>رقم الهاتف</div>
                <div className="fw-600"><i className="bi bi-telephone me-2 text-success" />{emp.phone || '—'}</div>
              </div>
              <div className="col-sm-6 col-lg-4">
                <div className="text-muted mb-1" style={{ fontSize: 12 }}>تاريخ التعيين</div>
                <div className="fw-600"><i className="bi bi-calendar-event me-2 text-warning" />{emp.hireDate ? new Date(emp.hireDate).toLocaleDateString('ar-EG') : '—'}</div>
              </div>
              <div className="col-sm-6 col-lg-4">
                <div className="text-muted mb-1" style={{ fontSize: 12 }}>نوع العقد</div>
                <div className="fw-600">
                  {emp.employmentType === 'full_time' && 'دوام كامل'}
                  {emp.employmentType === 'part_time' && 'دوام جزئي'}
                  {emp.employmentType === 'contract' && 'عقد مؤقت'}
                </div>
              </div>
              <div className="col-sm-6 col-lg-4">
                <div className="text-muted mb-1" style={{ fontSize: 12 }}>تصنيف الموظف</div>
                <div className="fw-600">
                  {emp.collarType === 'blue_collar' ? 'بلو كولر (Blue Collar)' : 'وايت كولر (White Collar)'}
                </div>
              </div>
              {emp.terminationReason && (
                <div className="col-sm-6 col-lg-4">
                  <div className="text-muted mb-1" style={{ fontSize: 12 }}>سبب ترك العمل</div>
                  <div className="fw-600 text-danger">{emp.terminationReason}</div>
                </div>
              )}
              {(emp.status === 'inactive' || emp.status === 'terminated') && (
                <div className="col-12 mt-2">
                  <div className="p-3 border rounded bg-light">
                    <div className="fw-700 mb-2 text-danger" style={{ fontSize: 13 }}>إجراءات إنهاء الخدمة</div>
                    <div className="d-flex flex-wrap gap-3" style={{ fontSize: 13 }}>
                      <span>{emp.offboarding?.assetsReturned ? '✅ تم تسليم العهد' : '❌ لم يتم تسليم العهد'}</span>
                      <span>{emp.offboarding?.papersCompleted ? '✅ تم استيفاء الأوراق' : '❌ أوراق غير مكتملة'}</span>
                      <span>{emp.offboarding?.duesSettled ? '✅ تمت تسوية المستحقات' : '❌ مستحقات معلقة'}</span>
                    </div>
                    {emp.offboarding?.notes && <div className="text-muted mt-2" style={{ fontSize: 12 }}>ملاحظات: {emp.offboarding.notes}</div>}
                  </div>
                </div>
              )}
              <div className="col-sm-6 col-lg-4">
                <div className="text-muted mb-1" style={{ fontSize: 12 }}>إجمالي الراتب</div>
                <div className="fw-600 text-success"><i className="bi bi-cash-coin me-2" />{totalSalary.toLocaleString()} {emp.salary?.currency || 'ج.م'}</div>
              </div>
              <div className="col-sm-6 col-lg-4">
                <div className="text-muted mb-1" style={{ fontSize: 12 }}>رصيد الإجازات المتبقي</div>
                <div className="fw-600 text-primary"><i className="bi bi-calendar2-check me-2" />{typeof emp.leaveBalance === 'object' && emp.leaveBalance !== null ? (emp.leaveBalance.annual ?? 21) : (emp.leaveBalance ?? 21)} يوم</div>
              </div>
              <div className="col-sm-6 col-lg-4">
                <div className="text-muted mb-1" style={{ fontSize: 12 }}>الموقع</div>
                <div className="fw-600"><i className="bi bi-geo-alt me-2 text-info" />{emp.workLocation || '—'}</div>
              </div>
            </div>

            <hr className="erp-divider my-4" />

            <h6 className="fw-700 mb-3"><i className="bi bi-wallet2 me-2 text-primary" />تفاصيل الراتب</h6>
            <div className="table-responsive">
              <table className="erp-table table-bordered mb-0">
                <tbody>
                  <tr><td width="30%" className="text-muted">الراتب الأساسي</td><td className="fw-600">{emp.salary?.basic?.toLocaleString() || 0}</td></tr>
                  <tr><td className="text-muted">بدل السكن</td><td className="fw-600">{emp.salary?.housing?.toLocaleString() || 0}</td></tr>
                  <tr><td className="text-muted">بدل المواصلات</td><td className="fw-600">{emp.salary?.transport?.toLocaleString() || 0}</td></tr>
                </tbody>
              </table>
            </div>

            <hr className="erp-divider my-4" />

            {/* Documents Section */}
            <h6 className="fw-700 mb-3"><i className="bi bi-file-earmark-text me-2 text-primary" />مستندات الموظف</h6>
            
            {canEdit && (
              <form onSubmit={handleDocUpload} className="mb-4 p-3 border rounded bg-light" style={{ borderColor: 'var(--border)' }}>
                <div className="row g-2 align-items-end">
                  <div className="col-md-4">
                    <label className="form-label" style={{ fontSize: 13 }}>اسم المستند</label>
                    <input type="text" className="form-control form-control-sm" value={docName} onChange={e => setDocName(e.target.value)} placeholder="مثال: صورة البطاقة" />
                  </div>
                  <div className="col-md-3">
                    <label className="form-label" style={{ fontSize: 13 }}>نوع المستند</label>
                    <select className="form-select form-select-sm" value={docType} onChange={e => setDocType(e.target.value)}>
                      <option value="national_id">هوية وطنية</option>
                      <option value="passport">جواز سفر</option>
                      <option value="contract">عقد عمل</option>
                      <option value="certificate">شهادة</option>
                      <option value="other">أخرى</option>
                    </select>
                  </div>
                  <div className="col-md-3">
                    <label className="form-label" style={{ fontSize: 13 }}>الملف</label>
                    <input type="file" className="form-control form-control-sm" required onChange={e => setDocFile(e.target.files[0])} />
                  </div>
                  <div className="col-md-2">
                    <button type="submit" className="btn btn-sm btn-primary w-100" disabled={uploadingDoc}>
                      {uploadingDoc ? <span className="spinner-border spinner-border-sm" /> : <><i className="bi bi-upload me-1" /> رفع</>}
                    </button>
                  </div>
                </div>
              </form>
            )}

            <div className="table-responsive">
              <table className="erp-table">
                <thead>
                  <tr>
                    <th>اسم المستند</th>
                    <th>النوع</th>
                    <th>تاريخ الرفع</th>
                    <th className="text-end">الإجراءات</th>
                  </tr>
                </thead>
                <tbody>
                  {emp.documents && emp.documents.length > 0 ? (
                    emp.documents.map(doc => (
                      <tr key={doc._id}>
                        <td className="fw-bold">{doc.name}</td>
                        <td>
                          {doc.type === 'national_id' ? 'هوية' : doc.type === 'passport' ? 'جواز سفر' : doc.type === 'contract' ? 'عقد' : doc.type === 'certificate' ? 'شهادة' : 'أخرى'}
                        </td>
                        <td>{new Date(doc.uploadedAt).toLocaleDateString('ar-EG')}</td>
                        <td className="text-end">
                          <a href={`${import.meta.env.VITE_API_URL?.replace('/api', '') || 'http://localhost:5000'}${doc.url}`} target="_blank" rel="noreferrer" className="btn btn-sm btn-outline-info">
                            <i className="bi bi-download me-1" /> تحميل / عرض
                          </a>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr><td colSpan="4" className="text-center text-muted py-3">لا توجد مستندات مرفوعة لهذا الموظف</td></tr>
                  )}
                </tbody>
              </table>
            </div>

          </div>
        </div>
      </div>
    </div>
  )
}
