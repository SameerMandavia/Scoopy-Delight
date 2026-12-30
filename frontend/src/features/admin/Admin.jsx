import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import AdminActivity from './sections/AdminActivity'
import AdminCoupons from './sections/AdminCoupons'
import AdminCustomers from './sections/AdminCustomers'
import AdminMenu from './sections/AdminMenu'
import AdminMessages from './sections/AdminMessages'
import AdminOrders from './sections/AdminOrders'
import AdminOverview from './sections/AdminOverview'
import AdminReports from './sections/AdminReports'
import AdminStaff from './sections/AdminStaff'
import AdminShop from './sections/AdminShop'
import ThemesAdmin from './sections/ThemesAdmin'
import { useCatalog } from '@/shared/context/CatalogContext'
import { useToast } from '@/shared/context/ToastContext'
import { sectionOf, TABS } from '@/shared/data/adminSections'
import { api } from '@/shared/utils/api'

const BODIES = { overview: AdminOverview, orders: AdminOrders, menu: AdminMenu, coupons: AdminCoupons, customers: AdminCustomers, reports: AdminReports, staff: AdminStaff, messages: AdminMessages, shop: AdminShop, themes: ThemesAdmin, activity: AdminActivity }

/** The staff area. The sidebar is in StaffNav; each section draws its own title and actions. */
export default function Admin() {
  const tab = sectionOf(useLocation())
  const { show } = useToast()
  useCatalog() // re-draw when stock changes
  /** Sends a change to the server; shows the reason if it is refused. */
  const send = async (path, options, done) => {
    try {
      await api(path, options)
      if (done) show({ message: done })
      return true
    } catch (e) {
      show({ message: e.message })
      return false
    }
  }
  const log = (message) => { send('/admin/activity', { method: 'POST', body: { message } }) }
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' })
    document.title = `${TABS.find((s) => s.id === tab).label} | Scoopy Delight admin`
  }, [tab])
  const Body = BODIES[tab]
  return <Body send={send} log={log} />
}
