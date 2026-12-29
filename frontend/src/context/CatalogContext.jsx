import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { applyServerCatalog } from '../data/flavours'
import { applyServerShop } from '../data/config'
import { api } from '../utils/api'

const CatalogContext = createContext({ version: 0, loaded: true, refresh: async () => {} })
const EVERY = 30000

/** Keeps prices, stock and the shop details in step with the server. Offline, the last known menu stays on screen. */
export function CatalogProvider({ children }) {
  const [version, setVersion] = useState(0)
  const [loaded, setLoaded] = useState(false) // the server has answered, or cannot be reached
  const refresh = useCallback(async () => {
    // each on its own: offline or failed, we keep what we have
    const changed = await Promise.all([
      api('/flavours').then(({ items }) => applyServerCatalog(items)).catch(() => false),
      api('/shop').then(applyServerShop).catch(() => false),
    ])
    if (changed.some(Boolean)) setVersion((v) => v + 1)
    setLoaded(true)
  }, [])

  useEffect(() => {
    refresh()
    const tick = () => { if (document.visibilityState === 'visible') refresh() }
    const timer = setInterval(tick, EVERY)
    window.addEventListener('focus', tick)
    window.addEventListener('online', tick)
    return () => { clearInterval(timer); window.removeEventListener('focus', tick); window.removeEventListener('online', tick) }
  }, [refresh])

  const value = useMemo(() => ({ version, loaded, refresh }), [version, loaded, refresh])
  return <CatalogContext.Provider value={value}>{children}</CatalogContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export const useCatalog = () => useContext(CatalogContext)
