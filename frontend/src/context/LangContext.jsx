import React, { createContext, useContext, useState, useEffect } from 'react'

const LangContext = createContext(null)

export function LangProvider({ children }) {
  const [lang, setLang] = useState(() => localStorage.getItem('erp_lang') || 'ar')

  useEffect(() => {
    document.documentElement.setAttribute('lang', lang)
    document.documentElement.setAttribute('dir', lang === 'ar' ? 'rtl' : 'ltr')
    localStorage.setItem('erp_lang', lang)
  }, [lang])

  const toggleLang = () => setLang(l => l === 'ar' ? 'en' : 'ar')
  const isRTL = lang === 'ar'

  return <LangContext.Provider value={{ lang, toggleLang, isRTL }}>{children}</LangContext.Provider>
}

export const useLang = () => useContext(LangContext)
