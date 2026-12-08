import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { employeesAPI } from '../../api/employees.api'
import toast from 'react-hot-toast'

export default function EmployeeImport() {
  const navigate = useNavigate()
  const [file, setFile] = useState(null)
  const [collarType, setCollarType] = useState('white_collar')
  const [loading, setLoading] = useState(false)
  const [results, setResults] = useState(null)
  const [errorDetail, setErrorDetail] = useState(null)

  const handleDownloadTemplate = async () => {
    try {
      const res = await employeesAPI.getTemplate()
      const url = window.URL.createObjectURL(new Blob([res.data]))
      const link = document.createElement('a')
      link.href = url
      link.setAttribute('download', 'employees_template.xlsx')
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
    formData.append('collarType', collarType)

    setLoading(true)
    setResults(null)
    setErrorDetail(null)
    try {
      const { data } = await employeesAPI.importExcel(formData)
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
          <h1 className="erp-page-title">استيراد الموظفين</h1>
          <div className="erp-breadcrumb">إضافة موظفين جدد دفعة واحدة عبر ملف Excel</div>
        </div>
        <button className="btn btn-outline-secondary" onClick={() => navigate('/employees')}>
          <i className="bi bi-arrow-right me-2" />قائمة الموظفين
        </button>
      </div>

      <div className="row g-4">
        <div className="col-md-6">
          <div className="erp-card p-4">
            <h5 className="fw-700 mb-3"><i className="bi bi-upload me-2 text-primary" />رفع ملف Excel</h5>

            <div className="alert alert-info py-2" style={{ fontSize: 13 }}>
              يرجى التأكد من مطابقة الملف لنموذج النظام. <strong>هام جداً:</strong> اكتب رقم بصمة الموظف في عمود "رقم الموظف".
              <button className="btn btn-link btn-sm p-0 ms-2 fw-bold" onClick={handleDownloadTemplate}>تحميل النموذج</button>
            </div>

            <form onSubmit={handleImport}>
            <div className="mb-3">
              <label className="form-label fw-600">تصنيف الموظفين في هذا الشيت</label>
              <select className="form-select" value={collarType} onChange={e => setCollarType(e.target.value)}>
                <option value="white_collar">وايت كولر (White Collar)</option>
                <option value="blue_collar">بلو كولر (Blue Collar)</option>
              </select>
            </div>
              <div className="mb-4">
                <label className="form-label">اختر الملف (.xlsx, .xls)</label>
                <input
                  type="file"
                  className="form-control"
                  accept=".xlsx,.xls,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel"
                  onChange={e => { setFile(e.target.files[0]); setErrorDetail(null); setResults(null) }}
                  required
                />
                {file && (
                  <div className="form-text text-success mt-1">
                    <i className="bi bi-file-earmark-excel me-1" />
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
                <div><strong>كود الخطأ:</strong> {errorDetail.status || 'لا يوجد'}</div>
                <div><strong>الرسالة:</strong> {errorDetail.msg}</div>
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
                  <div className="text-muted">موظف تمت إضافته</div>
                </div>
                <div className="col-6">
                  <div className="display-4 fw-bold text-danger">{results.failed}</div>
                  <div className="text-muted">موظف فشل استيراده</div>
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
