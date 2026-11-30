import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { attendanceAPI } from '../../api/attendance.api'
import toast from 'react-hot-toast'

export default function AttendanceImport() {
  const navigate = useNavigate()
  const [file, setFile] = useState(null)
  const [fileType, setFileType] = useState('excel') // 'excel' or 'mdb'
  const [loading, setLoading] = useState(false)
  const [results, setResults] = useState(null)
  const [errorDetail, setErrorDetail] = useState(null)

  const handleDownloadTemplate = async () => {
    try {
      const res = await attendanceAPI.getTemplate()
      const url = window.URL.createObjectURL(new Blob([res.data]))
      const link = document.createElement('a')
      link.href = url
      link.setAttribute('download', 'attendance_template.xlsx')
      document.body.appendChild(link)
      link.click()
      link.remove()
    } catch {
      toast.error('فشل تحميل النموذج')
    }
  }

  const handleImport = async (e) => {
    e.preventDefault()
    if (!file) return toast.error('الرجاء اختيار ملف')

    const formData = new FormData()
    formData.append('file', file)

    setLoading(true)
    setResults(null)
    setErrorDetail(null)
    try {
      const { data } = fileType === 'excel' 
        ? await attendanceAPI.importExcel(formData)
        : await attendanceAPI.importMdb(formData)
        
      const importResults = data.results ?? data.data?.results
      setResults(importResults)
      toast.success(data.message || 'تم الاستيراد بنجاح')
    } catch (err) {
      const status = err.response?.status
      const msg = err.response?.data?.message || err.message || 'فشل استيراد الملف'
      setErrorDetail({ status, msg })
      toast.error(msg)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div>
      <div className="erp-page-header">
        <div>
          <h1 className="erp-page-title">استيراد سجلات البصمة</h1>
          <div className="erp-breadcrumb">استيراد ملفات Excel أو MDB من جهاز البصمة</div>
        </div>
        <button className="btn btn-outline-secondary" onClick={() => navigate('/attendance')}>
          <i className="bi bi-arrow-right me-2" />سجل الحضور
        </button>
      </div>

      <div className="row g-4">
        <div className="col-md-6">
          <div className="erp-card p-4">
            <h5 className="fw-700 mb-3"><i className="bi bi-upload me-2 text-primary" />رفع ملف البصمة</h5>

            <div className="mb-3 d-flex gap-3">
              <div className="form-check">
                <input className="form-check-input" type="radio" name="fileType" id="typeExcel" checked={fileType === 'excel'} onChange={() => { setFileType('excel'); setFile(null); setResults(null); }} />
                <label className="form-check-label" htmlFor="typeExcel">ملف إكسيل (.xlsx)</label>
              </div>
              <div className="form-check">
                <input className="form-check-input" type="radio" name="fileType" id="typeMdb" checked={fileType === 'mdb'} onChange={() => { setFileType('mdb'); setFile(null); setResults(null); }} />
                <label className="form-check-label" htmlFor="typeMdb">قاعدة بيانات ماكينة البصمة (.mdb)</label>
              </div>
            </div>

            {fileType === 'excel' && (
              <div className="alert alert-info py-2" style={{ fontSize: 13 }}>
                يرجى التأكد من مطابقة الملف لنموذج النظام لضمان نجاح الاستيراد.
                <button className="btn btn-link btn-sm p-0 ms-2 fw-bold" onClick={handleDownloadTemplate}>تحميل النموذج</button>
              </div>
            )}
            
            {fileType === 'mdb' && (
              <div className="alert alert-warning py-2" style={{ fontSize: 13 }}>
                يتم سحب ملف البصمة attBackup.mdb من فلاشة الماكينة (ZKTeco) ورفعه هنا مباشرة.
              </div>
            )}

            <form onSubmit={handleImport}>
              <div className="mb-4">
                <label className="form-label">اختر الملف</label>
                <input
                  type="file"
                  className="form-control"
                  accept={fileType === 'excel' ? ".xlsx,.xls,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel" : ".mdb"}
                  onChange={e => { setFile(e.target.files[0]); setErrorDetail(null); setResults(null) }}
                  required
                />
                {file && (
                  <div className="form-text text-success mt-1">
                    <i className={fileType === 'excel' ? "bi bi-file-earmark-excel me-1" : "bi bi-database me-1"} />
                    الملف: {file.name} ({(file.size / 1024).toFixed(1)} KB)
                  </div>
                )}
              </div>
              <button type="submit" className="btn btn-primary w-100" disabled={loading || !file}>
                {loading
                  ? <span className="spinner-border spinner-border-sm" />
                  : <><i className="bi bi-cloud-arrow-up me-2" />بدء الاستيراد</>
                }
              </button>
            </form>

            {errorDetail && (
              <div className="alert alert-danger mt-3" style={{ fontSize: 13 }}>
                <div className="fw-bold mb-1">❌ فشل الاستيراد</div>
                <div><strong>كود الخطأ:</strong> {errorDetail.status || 'لا يوجد (Network Error)'}</div>
                <div><strong>الرسالة:</strong> {errorDetail.msg}</div>
                {errorDetail.status === 403 && (
                  <div className="mt-2 text-warning">⚠️ ليس لديك صلاحية – يجب أن يكون دورك: admin أو hr أو manager</div>
                )}
                {errorDetail.status === 401 && (
                  <div className="mt-2 text-warning">⚠️ انتهت الجلسة – يرجى تسجيل الدخول مجدداً</div>
                )}
                {!errorDetail.status && (
                  <div className="mt-2 text-warning">⚠️ تأكد أن الـ Backend شغّال على المنفذ 5000</div>
                )}
              </div>
            )}
          </div>
        </div>

        <div className="col-md-6">
          {results && (
            <div className="erp-card p-4 animate-fade-up border-success border-2">
              <h5 className="fw-700 mb-4"><i className="bi bi-clipboard2-data me-2 text-success" />نتائج الاستيراد</h5>

              <div className="row text-center mb-4">
                <div className="col-6">
                  <div className="display-4 fw-bold text-success">{results.success}</div>
                  <div className="text-muted">سجل ناجح</div>
                </div>
                <div className="col-6">
                  <div className="display-4 fw-bold text-danger">{results.failed}</div>
                  <div className="text-muted">سجل فاشل</div>
                </div>
              </div>

              {results.errors?.length > 0 && (
                <div className="alert alert-danger mb-0" style={{ fontSize: 13, maxHeight: 200, overflowY: 'auto' }}>
                  <div className="fw-bold mb-2">تفاصيل الأخطاء:</div>
                  <ul className="mb-0 ps-3">
                    {results.errors.map((err, i) => <li key={i}>{err}</li>)}
                  </ul>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
