import React, { lazy, Suspense } from 'react'
import { Routes, Route, Navigate } from 'react-router-dom'
import { useAuth } from './context/AuthContext'
import MainLayout from './layouts/MainLayout'
import AuthLayout from './layouts/AuthLayout'

// Auth Pages
import Login from './modules/auth/Login'
import Register from './modules/auth/Register'
import ForgotPassword from './modules/auth/ForgotPassword'

// Core HR Pages
import Dashboard from './modules/dashboard/Dashboard'
import EmployeeList from './modules/employees/EmployeeList'
import EmployeeForm from './modules/employees/EmployeeForm'
import EmployeeImport from './modules/employees/EmployeeImport'
import EmployeeProfile from './modules/employees/EmployeeProfile'
import DepartmentList from './modules/employees/DepartmentList'
import AttendanceList from './modules/attendance/AttendanceList'
import AttendanceImport from './modules/attendance/AttendanceImport'

// Phase 2 Pages
import PayrollList from './modules/payroll/PayrollList'
import LeaveList from './modules/leaves/LeaveList'
import JobBoard from './modules/recruitment/JobBoard'
import PerformanceDashboard from './modules/performance/PerformanceDashboard'
import ShiftList from './modules/shifts/ShiftList'
import ReportsPage from './modules/reports/ReportsPage'

const Spinner = () => (
  <div className="d-flex justify-content-center align-items-center vh-100">
    <div className="spinner-border text-primary" />
  </div>
)

const ProtectedRoute = ({ children }) => {
  const { user, loading } = useAuth()
  if (loading) return <Spinner />
  return user ? children : <Navigate to="/login" replace />
}

const GuestRoute = ({ children }) => {
  const { user, loading } = useAuth()
  if (loading) return <Spinner />
  return user ? <Navigate to="/dashboard" replace /> : children
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Navigate to="/dashboard" replace />} />
      
      {/* Guest Routes */}
      <Route element={<GuestRoute><AuthLayout /></GuestRoute>}>
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
      </Route>
      
      {/* Protected Routes */}
      <Route element={<ProtectedRoute><MainLayout /></ProtectedRoute>}>
        <Route path="/dashboard" element={<Dashboard />} />
        
        {/* HR */}
        <Route path="/employees" element={<EmployeeList />} />
        <Route path="/employees/new" element={<EmployeeForm />} />
        <Route path="/employees/import" element={<EmployeeImport />} />
        <Route path="/employees/edit/:id" element={<EmployeeForm />} />
        <Route path="/employees/:id" element={<EmployeeProfile />} />
        <Route path="/departments" element={<DepartmentList />} />
        <Route path="/attendance" element={<AttendanceList />} />
        <Route path="/attendance/import" element={<AttendanceImport />} />
        
        {/* Phase 2 */}
        <Route path="/payroll" element={<PayrollList />} />
        <Route path="/leaves" element={<LeaveList />} />
        <Route path="/recruitment" element={<JobBoard />} />
        <Route path="/performance" element={<PerformanceDashboard />} />
        <Route path="/shifts" element={<ShiftList />} />
        <Route path="/reports" element={<ReportsPage />} />
      </Route>

      {/* Catch all */}
      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  )
}
