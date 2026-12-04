import React, { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { employeesAPI, departmentsAPI } from '../../api/employees.api'
import { shiftsAPI } from '../../api/shifts.api'
import toast from 'react-hot-toast'

export default function EmployeeForm() {
  const { id } = useParams()
  const isEdit = Boolean(id)
  const navigate = useNavigate()
  
  const [departments, setDepartments] = useState([])
  const [shifts, setShifts] = useState([])
  const [locations, setLocations] = useState(() => {
    try { return JSON.parse(localStorage.getItem('erp_locations') || '[]') } catch { return [] }
  })
  const [newLocation, setNewLocation] = useState('')
  const [showAddLoc, setShowAddLoc] = useState(false)
  const [loading, setLoading] = useState(false)
  const [initialLoading, setInitialLoading] = useState(isEdit)
  
  const [form, setForm] = useState({
    employeeId: '',
    firstName: '', lastName: '', arabicName: '', englishName: '', email: '', phone: '',
    nationalId: '', insuranceNumber: '', dateOfBirth: '',
    gender: 'male', department: '', position: '', hireDate: '', contractDuration: '', contractEndDate: '', biometricId: '',
    workLocation: '', restDays: '', leaveBalance: 21, notes: '',
    employmentType: 'full_time', collarType: 'white_collar', shift: '',
    status: 'active', terminationDate: '', terminationReason: '',
    offboarding: { assetsReturned: false, papersCompleted: false, duesSettled: false, notes: '' },
    salary: { basic: 0, housing: 0, transport: 0 },
  })

  useEffect(() => {
    const init = async () => {
      try {
        const [resDepts, resShifts] = await Promise.all([
          departmentsAPI.getAll({ limit: 100 }),
          shiftsAPI.getAll()
        ])
        setDepartments(resDepts.data.data)
        setShifts(resShifts.data.shifts || [])

        if (isEdit) {
          const resEmp = await employeesAPI.getById(id)
          const emp = resEmp.data.employee
          setForm({
            employeeId: emp.employeeId || '',
            firstName: emp.firstName,
            lastName: emp.lastName,
            email: emp.email,
            phone: emp.phone || '',
            gender: emp.gender,
            department: emp.department?._id || '',
            position: emp.position,
            hireDate: emp.hireDate ? emp.hireDate.split('T')[0] : '',
            employmentType: emp.employmentType,
            shift: emp.shift?._id || emp.shift || '',
            salary: emp.salary || { basic: 0, housing: 0, transport: 0 },
          })
        }
      } catch {
        toast.error('فشل جلب البيانات')
      } finally {
        setInitialLoading(false)
      }
    }
    init()
  }, [id, isEdit])

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    try {
      const formData = new FormData()
      Object.keys(form).forEach(key => {
        if (key === 'salary') {
          formData.append(key, JSON.stringify(form[key]))
        } else {
          formData.append(key, form[key])
        }
      })

      if (isEdit) await employeesAPI.update(id, formData)
      else await employeesAPI.create(formData)
      
      toast.success(isEdit ? 'تم التحديث بنجاح' : 'تم إضافة الموظف بنجاح')
      navigate('/employees')
    } catch (err) {
      toast.error(err.response?.data?.message || 'حدث خطأ')
    } finally {
      setLoading(false)
    }
  }

  const set = (k) => (e) => setForm(f => ({ ...f, [k]: e.target.value }))
  const setSal = (k) => (e) => setForm(f => ({ ...f, salary: { ...f.salary, [k]: Number(e.target.value) } }))

  if (initialLoading) return <div className="text-center py-5"><div className="spinner-border text-primary" /></div>

  return (
    <div>
      <div className="erp-page-header">
        <div>
          <h1 className="erp-page-title">{isEdit ? 'تعديل بيانات موظف' : 'إضافة موظف جديد'}</h1>
          <div className="erp-breadcrumb">إدارة بيانات الموظف</div>
        </div>
        <button className="btn btn-outline-secondary" onClick={() => navigate('/employees')}>
          <i className="bi bi-arrow-right me-2" />عودة للقائمة
        </button>
      </div>

      <div className="erp-card p-4">
        <form onSubmit={handleSubmit}>
          
          <h5 className="fw-700 mb-3 text-primary"><i className="bi bi-person me-2" />البيانات الأساسية</h5>
          <div className="row g-3 mb-4">
            <div className="col-md-6">
              <label className="form-label">الاسم الأول *</label>
              <input type="text" className="form-control" value={form.firstName} onChange={set('firstName')} required />
            </div>
            <div className="col-md-6">
              <label className="form-label">اسم العائلة *</label>
              <input type="text" className="form-control" value={form.lastName} onChange={set('lastName')} required />
            </div>
            <div className="col-md-6">
              <label className="form-label">البريد الإلكتروني *</label>
              <input type="email" className="form-control" value={form.email} onChange={set('email')} required />
            </div>
            <div className="col-md-6">
              <label className="form-label">رقم الهاتف</label>
              <input type="text" className="form-control" value={form.phone} onChange={set('phone')} />
            </div>
            <div className="col-md-6">
              <label className="form-label">الاسم بالعربية</label>
              <input type="text" className="form-control" placeholder="الاسم رباعي بالعربية" value={form.arabicName} onChange={set('arabicName')} />
            </div>
            <div className="col-md-6">
              <label className="form-label">الاسم بالإنجليزية</label>
              <input type="text" className="form-control" placeholder="Full Name in English" value={form.englishName} onChange={set('englishName')} />
            </div>
            <div className="col-md-6">
              <label className="form-label">الرقم القومي</label>
              <input type="text" className="form-control" placeholder="14 رقم" value={form.nationalId} onChange={set('nationalId')} />
            </div>
            <div className="col-md-6">
              <label className="form-label">الرقم التأميني</label>
              <input type="text" className="form-control" value={form.insuranceNumber} onChange={set('insuranceNumber')} />
            </div>
            <div className="col-md-6">
              <label className="form-label">تاريخ الميلاد</label>
              <input type="date" className="form-control" value={form.dateOfBirth} onChange={set('dateOfBirth')} />
            </div>
            <div className="col-md-6">
              <label className="form-label">الجنس</label>
              <select className="form-select" value={form.gender} onChange={set('gender')}>
                <option value="male">ذكر</option>
                <option value="female">أنثى</option>
              </select>
            </div>
          </div>

          <h5 className="fw-700 mb-3 text-primary"><i className="bi bi-briefcase me-2" />بيانات الوظيفة</h5>
          <div className="row g-3 mb-4">
            <div className="col-md-6">
              <label className="form-label">رقم الموظف (رقم البصمة)</label>
              <input
                type="text"
                className="form-control"
                placeholder="مثال: EMP-0001 أو 001 أو أي رقم تختاره"
                value={form.employeeId}
                onChange={set('employeeId')}
              />
              <div className="form-text">اتركه فارغاً للتوليد التلقائي</div>
            </div>
            <div className="col-md-6">
              <label className="form-label">القسم *</label>
              <select className="form-select" value={form.department} onChange={set('department')} required>
                <option value="">-- اختر القسم --</option>
                {departments.map(d => <option key={d._id} value={d._id}>{d.name}</option>)}
              </select>
            </div>
            <div className="col-md-6">
              <label className="form-label">المسمى الوظيفي *</label>
              <input type="text" className="form-control" value={form.position} onChange={set('position')} required />
            </div>
            <div className="col-md-6">
              <label className="form-label">تاريخ التعيين *</label>
              <input type="date" className="form-control" value={form.hireDate} onChange={set('hireDate')} required />
            </div>
            <div className="col-md-6">
              <label className="form-label">مدة العقد</label>
              <input type="text" className="form-control" placeholder="مثال: سنة / سنتين / 6 شهور" value={form.contractDuration} onChange={set('contractDuration')} />
            </div>
            <div className="col-md-6">
              <label className="form-label">تاريخ انتهاء العقد</label>
              <input type="date" className="form-control" value={form.contractEndDate} onChange={set('contractEndDate')} />
            </div>
            <div className="col-md-6">
              <label className="form-label">نوع العقد</label>
              <select className="form-select" value={form.employmentType} onChange={set('employmentType')}>
                <option value="full_time">دوام كامل</option>
                <option value="part_time">دوام جزئي</option>
                <option value="contract">عقد مؤقت</option>
              </select>
            </div>
            <div className="col-md-6">
              <label className="form-label">تصنيف الموظف</label>
              <select className="form-select" value={form.collarType} onChange={set('collarType')}>
                <option value="white_collar">وايت كولر (White Collar)</option>
                <option value="blue_collar">بلو كولر (Blue Collar)</option>
              </select>
            </div>
            <div className="col-md-6">
              <label className="form-label">الشيفت (فترة العمل)</label>
              <select className="form-select" value={form.shift} onChange={set('shift')}>
                <option value="">-- بدون شيفت --</option>
                {shifts.map(s => <option key={s._id} value={s._id}>{s.name} ({s.startTime} - {s.endTime})</option>)}
              </select>
            </div>
            <div className="col-md-6">
              <label className="form-label">كود البصمة</label>
              <input type="text" className="form-control" value={form.biometricId} onChange={set('biometricId')} />
            </div>
            <div className="col-md-6">
              <label className="form-label d-flex justify-content-between align-items-center">
                <span>الموقع</span>
                <button type="button" className="btn btn-link btn-sm p-0 text-decoration-none" onClick={() => setShowAddLoc(v => !v)}>
                  {showAddLoc ? 'إلغاء' : '+ إضافة موقع جديد'}
                </button>
              </label>
              {showAddLoc ? (
                <div className="input-group">
                  <input type="text" className="form-control" placeholder="اكتب اسم الموقع الجديد..." value={newLocation} onChange={e => setNewLocation(e.target.value)} />
                  <button type="button" className="btn btn-primary" onClick={() => {
                    const loc = newLocation.trim()
                    if (!loc) return
                    const updated = Array.from(new Set([...locations, loc]))
                    setLocations(updated)
                    localStorage.setItem('erp_locations', JSON.stringify(updated))
                    setForm(p => ({ ...p, workLocation: loc }))
                    setNewLocation('')
                    setShowAddLoc(false)
                  }}>حفظ</button>
                </div>
              ) : (
                <select className="form-select" value={form.workLocation} onChange={set('workLocation')}>
                  <option value="">-- اختر الموقع --</option>
                  {Array.from(new Set([...locations, ...(form.workLocation ? [form.workLocation] : [])])).map(loc => (
                    <option key={loc} value={loc}>{loc}</option>
                  ))}
                </select>
              )}
            </div>
            <div className="col-md-6">
              <label className="form-label">أيام الراحة</label>
              <input type="text" className="form-control" placeholder="مثال: الجمعة، السبت" value={form.restDays} onChange={set('restDays')} />
            </div>
            <div className="col-md-6">
              <label className="form-label">رصيد الإجازات (أيام)</label>
              <input type="number" className="form-control" min="0" value={form.leaveBalance} onChange={set('leaveBalance')} />
            </div>
            <div className="col-12">
              <label className="form-label">ملاحظات</label>
              <textarea className="form-control" rows="2" placeholder="أي ملاحظات إضافية عن الموظف..." value={form.notes} onChange={set('notes')} />
            </div>
            <div className="col-md-6">
              <label className="form-label">حالة الموظف</label>
              <select className="form-select" value={form.status} onChange={set('status')}>
                <option value="active">نشط (Active)</option>
                <option value="inactive">غير نشط / ترك العمل (Inactive)</option>
                <option value="on_leave">في إجازة (On Leave)</option>
                <option value="terminated">منتهي الخدمة (Terminated)</option>
              </select>
            </div>
            {(form.status === 'inactive' || form.status === 'terminated') && (
              <>
                <div className="col-md-6">
                  <label className="form-label">تاريخ ترك العمل</label>
                  <input type="date" className="form-control" value={form.terminationDate} onChange={set('terminationDate')} />
                </div>
                <div className="col-md-6">
                  <label className="form-label">سبب ترك العمل</label>
                  <input type="text" className="form-control" placeholder="مثال: استقالة، انتهاء عقد، ..." value={form.terminationReason} onChange={set('terminationReason')} />
                </div>
                <div className="col-12 mt-3">
                  <div className="p-3 border rounded bg-light">
                    <h6 className="fw-700 mb-3 text-danger"><i className="bi bi-clipboard-check me-2" />إجراءات إنهاء الخدمة</h6>
                    <div className="row g-3">
                      <div className="col-md-4">
                        <div className="form-check">
                          <input className="form-check-input" type="checkbox" id="assetsReturned" checked={form.offboarding?.assetsReturned || false} onChange={(e) => setForm(p => ({ ...p, offboarding: { ...p.offboarding, assetsReturned: e.target.checked } }))} />
                          <label className="form-check-label" htmlFor="assetsReturned">تم تسليم العهد</label>
                        </div>
                      </div>
                      <div className="col-md-4">
                        <div className="form-check">
                          <input className="form-check-input" type="checkbox" id="papersCompleted" checked={form.offboarding?.papersCompleted || false} onChange={(e) => setForm(p => ({ ...p, offboarding: { ...p.offboarding, papersCompleted: e.target.checked } }))} />
                          <label className="form-check-label" htmlFor="papersCompleted">تم استيفاء الأوراق</label>
                        </div>
                      </div>
                      <div className="col-md-4">
                        <div className="form-check">
                          <input className="form-check-input" type="checkbox" id="duesSettled" checked={form.offboarding?.duesSettled || false} onChange={(e) => setForm(p => ({ ...p, offboarding: { ...p.offboarding, duesSettled: e.target.checked } }))} />
                          <label className="form-check-label" htmlFor="duesSettled">تمت تسوية المستحقات</label>
                        </div>
                      </div>
                      <div className="col-12">
                        <input type="text" className="form-control form-control-sm" placeholder="ملاحظات إجراءات إنهاء الخدمة (اختياري)..." value={form.offboarding?.notes || ''} onChange={(e) => setForm(p => ({ ...p, offboarding: { ...p.offboarding, notes: e.target.value } }))} />
                      </div>
                    </div>
                  </div>
                </div>
              </>
            )}
          </div>

          <h5 className="fw-700 mb-3 text-primary"><i className="bi bi-cash me-2" />الراتب</h5>
          <div className="row g-3 mb-4">
            <div className="col-md-4">
              <label className="form-label">الراتب الأساسي</label>
              <input type="number" className="form-control" value={form.salary.basic} onChange={setSal('basic')} min="0" />
            </div>
            <div className="col-md-4">
              <label className="form-label">بدل السكن</label>
              <input type="number" className="form-control" value={form.salary.housing} onChange={setSal('housing')} min="0" />
            </div>
            <div className="col-md-4">
              <label className="form-label">بدل المواصلات</label>
              <input type="number" className="form-control" value={form.salary.transport} onChange={setSal('transport')} min="0" />
            </div>
          </div>

          <div className="d-flex justify-content-end gap-2 mt-4 pt-3 border-top" style={{ borderColor: 'var(--border)' }}>
            <button type="button" className="btn btn-outline-secondary" onClick={() => navigate('/employees')}>إلغاء</button>
            <button type="submit" className="btn btn-primary" disabled={loading}>
              {loading ? <span className="spinner-border spinner-border-sm" /> : <><i className="bi bi-check-lg me-2" />حفظ البيانات</>}
            </button>
          </div>

        </form>
      </div>
    </div>
  )
}
