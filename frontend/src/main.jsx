import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { Toaster } from 'react-hot-toast'
import App from './App.jsx'
import { AuthProvider } from './context/AuthContext.jsx'
import { ThemeProvider } from './context/ThemeContext.jsx'
import { LangProvider } from './context/LangContext.jsx'
import 'bootstrap/dist/css/bootstrap.min.css'
import 'bootstrap-icons/font/bootstrap-icons.css'
import './index.css'

ReactDOM.createRoot(document.getElementById('root')).render(
  <BrowserRouter>
    <LangProvider>
      <ThemeProvider>
        <AuthProvider>
          <App />
          <Toaster position="top-center" toastOptions={{ duration: 3500, style: { fontFamily: 'Cairo, Inter, sans-serif', fontSize: '14px' } }} />
        </AuthProvider>
      </ThemeProvider>
    </LangProvider>
  </BrowserRouter>
)
