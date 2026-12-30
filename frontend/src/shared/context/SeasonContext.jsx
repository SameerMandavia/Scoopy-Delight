import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { isStaffPath } from '../data/adminSections'
import { SEASONS, getSeason } from '../data/seasons'
import { EVENT, getConfig, resolveSeason, syncConfig } from '../utils/seasonConfig'

export { SEASONS }
const SeasonContext = createContext(null)
const resolveNow = () => resolveSeason(getConfig(), new Date())

/**
 * The live theme is chosen by the admin (Admin > Themes): one fixed theme, or a calendar schedule.
 * The staff area is a work tool and always looks the same, except on the Themes page during a preview.
 * Visitors cannot change it. `preview(id)` lets the admin try a theme in their own tab without saving it. The inline script in index.html applies the same rule before first paint.
 */
export function SeasonProvider({ children }) {
  const [live, setLive] = useState(resolveNow)
  const [previewId, setPreviewId] = useState(null) // admin-only, this tab only, never saved
  const { pathname, search } = useLocation()
  const season = isStaffPath(pathname) ? (search.includes('tab=themes') && previewId) || 'classic' : previewId ?? live
  useEffect(() => { document.documentElement.dataset.season = season }, [season])
  useEffect(() => {
    const update = () => setLive(resolveNow())
    window.addEventListener(EVENT, update)
    window.addEventListener('storage', update) // another tab changed it
    document.addEventListener('visibilitychange', update) // the date may have rolled over
    const sync = () => { if (document.visibilityState === 'visible') syncConfig() } // the admin may have changed it
    syncConfig()
    document.addEventListener('visibilitychange', sync)
    const timer = setInterval(sync, 60000)
    return () => { clearInterval(timer); document.removeEventListener('visibilitychange', sync); window.removeEventListener(EVENT, update); window.removeEventListener('storage', update); document.removeEventListener('visibilitychange', update) }
  }, [])
  const preview = useCallback((id) => setPreviewId(id ?? null), [])
  const value = useMemo(() => ({ season, live, previewing: previewId, preview, current: getSeason(season) }), [season, live, previewId, preview])
  return <SeasonContext.Provider value={value}>{children}</SeasonContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export const useSeason = () => {
  const ctx = useContext(SeasonContext)
  if (!ctx) throw new Error('useSeason must be used inside <SeasonProvider>')
  return ctx
}
