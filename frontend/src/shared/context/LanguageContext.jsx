import { createContext, Fragment, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { HI } from '../data/hi'
import { toHindi } from '../data/hiText'

const KEY = 'scoopy-delight:lang'
const LanguageContext = createContext(null)
export const LANGS = [{ id: 'en', label: 'English', short: 'EN' }, { id: 'hi', label: 'हिन्दी', short: 'हि' }]

export function LanguageProvider({ children }) {
  const [lang, setLang] = useState(() => { try { return localStorage.getItem(KEY) === 'hi' ? 'hi' : 'en' } catch { return 'en' } })
  useEffect(() => {
    document.documentElement.lang = lang
    try { localStorage.setItem(KEY, lang) } catch { /* ignore */ }
  }, [lang])
  const toggle = useCallback(() => setLang((l) => (l === 'en' ? 'hi' : 'en')), [])
  /** t('key', 'English text', { n: 3 }): Hindi if available, else the English fallback; {n} placeholders are filled in. */
  const t = useCallback((key, en, vars) => {
    const s = (lang === 'hi' && HI[key]) || en
    return vars ? s.replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? '') : s
  }, [lang])
  /** tr('English text'): for text that comes from data, form checks or the server (see hiText.js). */
  const tr = useCallback((text) => (lang === 'hi' ? toHindi(text) : text), [lang])
  const locale = lang === 'hi' ? 'hi-IN' : 'en-IN' // for dates
  const value = useMemo(() => ({ lang, toggle, t, tr, locale }), [lang, toggle, t, tr, locale])
  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>
}

/** fill('Order {code} is here', { code: <strong>SD1</strong> }): like t()'s placeholders, but for elements. */
// eslint-disable-next-line react-refresh/only-export-components
export const fill = (text, parts) => text.split(/\{(\w+)\}/).map((s, i) => <Fragment key={i}>{i % 2 ? parts[s] : s}</Fragment>)

// eslint-disable-next-line react-refresh/only-export-components
export const useT = () => {
  const ctx = useContext(LanguageContext)
  if (!ctx) throw new Error('useT must be used inside <LanguageProvider>')
  return ctx
}
