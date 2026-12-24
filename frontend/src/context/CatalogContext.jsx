import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { applyServerCatalog } from '../data/flavours'
import { api } from '../utils/api'

const CatalogContext = createContext({ version: 0, refresh: async () => {} })
const EVERY = 30000

/** Keeps prices and stock in step with the server. Offline, the last known menu stays on screen. */
export function CatalogProvider({ children }) {
  const [version, setVersion] = useState(0)
  const refresh = useCallback(async () => {
    try {
      const { items } = await api('/flavours')
      if (applyServerCatalog(items)) setVersion((v) => v + 1)
    } catch { /* offline: keep what we have */ }
  }, [])

  useEffect(() => {
    refresh()
    const tick = () => { if (document.visibilityState === 'visible') refresh() }
    const timer = setInterval(tick, EVERY)
    window.addEventListener('focus', tick)
    window.addEventListener('online', tick)
    return () => { clearInterval(timer); window.removeEventListener('focus', tick); window.removeEventListener('online', tick) }
  }, [refresh])

  const value = useMemo(() => ({ version, refresh }), [version, refresh])
  return <CatalogContext.Provider value={value}>{children}</CatalogContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export const useCatalog = () => useContext(CatalogContext)
