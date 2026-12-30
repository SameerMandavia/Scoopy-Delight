import { createContext, useCallback, useContext, useMemo, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { FLAVOURS, LOW_STOCK } from '@/shared/data/flavours'
import { isStaffPath } from '@/shared/data/adminSections'
import useApi from '@/shared/hooks/useApi'
import { useAuth } from '@/features/auth/AuthContext'
import { useCatalog } from '@/shared/context/CatalogContext'

const StaffContext = createContext(null)
const SLIM_KEY = 'scoopy-delight:staff-slim:v1'

/** Is this a staff page with an admin on it, and what is waiting there: the numbers beside the sections. */
export function StaffProvider({ children }) {
  const { isAdmin, isKitchen, ready } = useAuth()
  const { pathname } = useLocation()
  useCatalog() // count again when stock changes
  const staff = (isAdmin && isStaffPath(pathname)) || (isKitchen && pathname === '/kitchen')
  const counts = staff && isAdmin // a kitchen login has no list of sections
  const checking = !ready && isStaffPath(pathname) // a reload: we do not know yet who this is, so show neither the shop nor the sections
  const [slim, setSlim] = useState(() => { try { return localStorage.getItem(SLIM_KEY) === 'yes' } catch { return false } }) // only icons in the sidebar
  const toggleSlim = useCallback(() => {
    setSlim(!slim)
    try { localStorage.setItem(SLIM_KEY, slim ? 'no' : 'yes') } catch { /* it lasts until the next reload */ }
  }, [slim])
  const { data: inbox, reload: reloadInbox } = useApi(counts ? '/admin/messages/open' : null, { every: 30000 })
  const { data: open } = useApi(counts ? '/admin/kitchen' : null, { every: 20000 })
  const messages = inbox?.count ?? 0
  const kitchen = (open ?? []).filter((o) => o.status === 'PLACED').length
  const menu = FLAVOURS.filter((f) => f.stock <= LOW_STOCK).length
  const value = useMemo(() => ({ staff, checking, slim, toggleSlim, waiting: { messages, kitchen, menu }, reloadInbox }), [staff, checking, slim, toggleSlim, messages, kitchen, menu, reloadInbox])
  return <StaffContext.Provider value={value}>{children}</StaffContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export const useStaff = () => {
  const ctx = useContext(StaffContext)
  if (!ctx) throw new Error('useStaff must be used inside <StaffProvider>')
  return ctx
}
