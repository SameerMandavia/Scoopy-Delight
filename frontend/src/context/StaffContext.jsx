import { createContext, useContext, useMemo } from 'react'
import { useLocation } from 'react-router-dom'
import { FLAVOURS, LOW_STOCK } from '../data/flavours'
import { isStaffPath } from '../data/adminSections'
import useApi from '../hooks/useApi'
import { useAuth } from './AuthContext'
import { useCatalog } from './CatalogContext'

const StaffContext = createContext(null)

/** Is this a staff page with an admin on it, and what is waiting there: the numbers beside the sections. */
export function StaffProvider({ children }) {
  const { isAdmin } = useAuth()
  const { pathname } = useLocation()
  useCatalog() // count again when stock changes
  const staff = isAdmin && isStaffPath(pathname)
  const { data: inbox, reload: reloadInbox } = useApi(staff ? '/admin/messages/open' : null, { every: 30000 })
  const { data: open } = useApi(staff ? '/admin/kitchen' : null, { every: 20000 })
  const messages = inbox?.count ?? 0
  const kitchen = (open ?? []).filter((o) => o.status === 'PLACED').length
  const menu = FLAVOURS.filter((f) => f.stock <= LOW_STOCK).length
  const value = useMemo(() => ({ staff, waiting: { messages, kitchen, menu }, reloadInbox }), [staff, messages, kitchen, menu, reloadInbox])
  return <StaffContext.Provider value={value}>{children}</StaffContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export const useStaff = () => {
  const ctx = useContext(StaffContext)
  if (!ctx) throw new Error('useStaff must be used inside <StaffProvider>')
  return ctx
}
