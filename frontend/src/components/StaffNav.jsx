import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { Link, useLocation } from 'react-router-dom'
import { Offcanvas } from 'react-bootstrap'
import { FaAngleDoubleLeft, FaBars, FaChartBar, FaChartLine, FaClipboardList, FaEllipsisH, FaEnvelope, FaExternalLinkAlt, FaHistory, FaIceCream, FaPalette, FaSignOutAlt, FaStore, FaTags, FaUserCircle, FaUserLock, FaUsers, FaUtensils } from 'react-icons/fa'
import { GROUPS, SECTIONS, sectionLink, sectionOf } from '@/shared/data/adminSections'
import { useAuth } from '../context/AuthContext'
import { useStaff } from '../context/StaffContext'
import ThemeToggle from '@/shared/ui/ThemeToggle'

const ICONS = { overview: FaChartLine, orders: FaClipboardList, kitchen: FaUtensils, messages: FaEnvelope, menu: FaIceCream, coupons: FaTags, shop: FaStore, themes: FaPalette, staff: FaUserLock, reports: FaChartBar, customers: FaUsers, activity: FaHistory }
const WAITS = { messages: 'to answer', kitchen: 'new', menu: 'low on stock' }
const DAILY = GROUPS[0].items

function Waiting({ id }) {
  const n = useStaff().waiting[id]
  return n ? <span className="staff-count">{n}<span className="visually-hidden"> {WAITS[id]}</span></span> : null
}

/** `place`: the sidebar and the sheet each have their own marker that slides to the open section. */
function Sections({ current, place }) {
  return GROUPS.map((g) => (
    <div key={g.name} className="staff-group">
      <h2><span className="staff-name">{g.name}</span></h2>
      <ul className="list-unstyled mb-0">
        {g.items.map((s) => {
          const Icon = ICONS[s.id]
          return <li key={s.id}><Link to={sectionLink(s)} className="staff-link" aria-current={s.id === current ? 'page' : undefined}>{s.id === current && <motion.i layoutId={`staff-on-${place}`} className="staff-pill" aria-hidden="true" transition={{ duration: .22, ease: 'easeOut' }} />}<Icon aria-hidden="true" /><span className="staff-name">{s.label}</span><Waiting id={s.id} /></Link></li>
        })}
      </ul>
    </div>
  ))
}

/** `children`: the last row. In the sidebar that is the collapse button. */
function Foot({ children }) {
  const { user, logout } = useAuth()
  return (
    <div className="staff-foot">
      <Link to="/" className="staff-link"><FaExternalLinkAlt aria-hidden="true" /><span className="staff-name">See the shop</span></Link>
      <button type="button" className="staff-link" onClick={logout}><FaSignOutAlt aria-hidden="true" /><span className="staff-name">Log out</span></button>
      <Link to="/account" className="staff-link staff-who"><FaUserCircle aria-hidden="true" /><span className="staff-name">{user.name}</span></Link>
      {children}
    </div>
  )
}

const Brand = () => <Link to="/admin" className="staff-brand" aria-label="Scoopy Delight, admin overview"><FaIceCream aria-hidden="true" /><span>Scoopy Delight</span></Link>

/** With only icons, the name of the one you point at or reach with the keyboard. It is outside the sidebar, which scrolls and would cut it off. */
function useNames(slim) {
  const [tip, setTip] = useState(null)
  const show = (e, wanted = true) => {
    const link = slim && wanted && e.target.closest('.staff-link')
    if (!link) return setTip(null)
    const box = link.getBoundingClientRect()
    setTip({ text: link.querySelector('.staff-name').textContent, top: box.top + box.height / 2, left: box.right + 10 })
  }
  const hide = () => setTip(null)
  const on = { onPointerOver: (e) => show(e, e.pointerType !== 'touch'), onPointerLeave: hide, onFocus: (e) => show(e, e.target.matches(':focus-visible')), onBlur: hide, onScrollCapture: hide, onKeyDown: (e) => { if (e.key === 'Escape') hide() } }
  return [on, slim && tip && <span className="staff-tip" style={{ top: tip.top, left: tip.left }} aria-hidden="true">{tip.text}</span>, hide]
}

/** For a kitchen login: there is only one page, so there is nothing to choose. */
export function KitchenBar() {
  const { user, logout } = useAuth()
  return (
    <header className="staff-top">
      <span className="staff-brand"><FaIceCream aria-hidden="true" /><span>Scoopy Delight</span></span>
      <div className="d-flex align-items-center"><span className="kitchen-who">{user.name}</span><ThemeToggle /><button type="button" className="staff-link w-auto" onClick={logout}><FaSignOutAlt aria-hidden="true" />Log out</button></div>
    </header>
  )
}

/** Keeps the place of the sidebar while the page finds out who is logged in. */
export const StaffNavEmpty = () => <><div className="staff-side d-none d-lg-flex" /><div className="staff-top d-lg-none" /></>

/** Wide screens: a sidebar that can shrink to icons. Phones and tablets: a top bar, a bottom bar with the daily pages, and a sheet with all of them. */
export default function StaffNav() {
  const location = useLocation()
  const current = sectionOf(location)
  const [open, setOpen] = useState(false)
  const { slim, toggleSlim } = useStaff()
  const [names, tip, hideTip] = useNames(slim)
  useEffect(() => { setOpen(false) }, [location])
  useEffect(() => { import('../pages/Kitchen'); import('../pages/Admin') }, []) // so that going from one to the other shows no placeholder
  const inMore = !DAILY.some((s) => s.id === current)
  const label = SECTIONS.find((s) => s.id === current).label
  return (
    <>
      <motion.aside layoutRoot className="staff-side d-none d-lg-flex" {...names}>
        <Brand />
        <motion.nav layoutScroll aria-label="Admin sections"><Sections current={current} place="side" /></motion.nav>
        <Foot>
          <button type="button" className="staff-link staff-fold" onClick={() => { hideTip(); toggleSlim() }}><FaAngleDoubleLeft aria-hidden="true" /><span className="staff-name">{slim ? 'Open the sidebar' : <>Collapse<span className="visually-hidden"> the sidebar</span></>}</span></button>
        </Foot>
      </motion.aside>
      {tip}
      <header className="staff-top d-lg-none">
        <Brand />
        <div className="d-flex"><ThemeToggle /><button type="button" className="staff-burger" aria-haspopup="dialog" onClick={() => setOpen(true)} aria-label="All sections"><FaBars aria-hidden="true" /></button></div>
      </header>
      <nav className="bottom-nav staff-bottom d-lg-none" aria-label="Daily pages">
        {DAILY.map((s) => {
          const Icon = ICONS[s.id]
          return <Link key={s.id} to={sectionLink(s)} className={`bn-item ${s.id === current ? 'active' : ''}`} aria-current={s.id === current ? 'page' : undefined}><span className="bn-ico"><Icon aria-hidden="true" /><Waiting id={s.id} /></span><span>{s.label}</span></Link>
        })}
        <button type="button" className={`bn-item ${inMore ? 'active' : ''}`} aria-haspopup="dialog" onClick={() => setOpen(true)}><span className="bn-ico"><FaEllipsisH aria-hidden="true" /></span><span>More</span>{inMore && <span className="visually-hidden">, now on {label}</span>}</button>
      </nav>
      <Offcanvas show={open} onHide={() => setOpen(false)} placement="bottom" className="staff-sheet" aria-labelledby="staff-sheet-h">
        <Offcanvas.Header closeButton><Offcanvas.Title id="staff-sheet-h" as="h2" className="h5">All sections</Offcanvas.Title></Offcanvas.Header>
        <Offcanvas.Body>
          <nav aria-label="Admin sections"><Sections current={current} place="sheet" /></nav>
          <Foot />
        </Offcanvas.Body>
      </Offcanvas>
    </>
  )
}
