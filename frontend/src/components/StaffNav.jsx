import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { Offcanvas } from 'react-bootstrap'
import { FaBars, FaChartLine, FaClipboardList, FaEllipsisH, FaEnvelope, FaExternalLinkAlt, FaHistory, FaIceCream, FaPalette, FaSignOutAlt, FaStore, FaTags, FaUsers, FaUtensils } from 'react-icons/fa'
import { GROUPS, SECTIONS, sectionLink, sectionOf } from '../data/adminSections'
import { useAuth } from '../context/AuthContext'
import { useStaff } from '../context/StaffContext'
import ThemeToggle from './ThemeToggle'

const ICONS = { overview: FaChartLine, orders: FaClipboardList, kitchen: FaUtensils, messages: FaEnvelope, menu: FaIceCream, coupons: FaTags, shop: FaStore, themes: FaPalette, customers: FaUsers, activity: FaHistory }
const WAITS = { messages: 'to answer', kitchen: 'new', menu: 'low on stock' }
const DAILY = GROUPS[0].items

function Waiting({ id }) {
  const n = useStaff().waiting[id]
  return n ? <span className="staff-count">{n}<span className="visually-hidden"> {WAITS[id]}</span></span> : null
}

function Sections({ current }) {
  return GROUPS.map((g) => (
    <div key={g.name} className="staff-group">
      <h2>{g.name}</h2>
      <ul className="list-unstyled mb-0">
        {g.items.map((s) => {
          const Icon = ICONS[s.id]
          return <li key={s.id}><Link to={sectionLink(s)} className="staff-link" aria-current={s.id === current ? 'page' : undefined}><Icon aria-hidden="true" /><span>{s.label}</span><Waiting id={s.id} /></Link></li>
        })}
      </ul>
    </div>
  ))
}

function Foot() {
  const { user, logout } = useAuth()
  return (
    <div className="staff-foot">
      <Link to="/" className="staff-link"><FaExternalLinkAlt aria-hidden="true" /><span>See the shop</span></Link>
      <button type="button" className="staff-link" onClick={logout}><FaSignOutAlt aria-hidden="true" /><span>Log out</span></button>
      <div className="staff-who"><Link to="/account">{user.name}</Link><ThemeToggle /></div>
    </div>
  )
}

const Brand = () => <Link to="/admin" className="staff-brand" aria-label="Scoopy Delight, admin overview"><FaIceCream aria-hidden="true" /><span>Scoopy Delight</span></Link>

/** Wide screens: a sidebar. Phones and tablets: a top bar, a bottom bar with the daily pages, and a sheet with all of them. */
export default function StaffNav() {
  const location = useLocation()
  const current = sectionOf(location)
  const [open, setOpen] = useState(false)
  useEffect(() => { setOpen(false) }, [location])
  const inMore = !DAILY.some((s) => s.id === current)
  const label = SECTIONS.find((s) => s.id === current).label
  return (
    <>
      <aside className="staff-side d-none d-lg-flex">
        <Brand />
        <nav aria-label="Admin sections"><Sections current={current} /></nav>
        <Foot />
      </aside>
      <header className="staff-top d-lg-none">
        <Brand />
        <button type="button" className="staff-burger" aria-haspopup="dialog" onClick={() => setOpen(true)} aria-label="All sections"><FaBars aria-hidden="true" /></button>
      </header>
      <nav className="bottom-nav staff-bottom d-lg-none" aria-label="Daily pages">
        {DAILY.map((s) => {
          const Icon = ICONS[s.id]
          return <Link key={s.id} to={sectionLink(s)} className={`bn-item ${s.id === current ? 'active' : ''}`} aria-current={s.id === current ? 'page' : undefined}><span className="bn-ico"><Icon aria-hidden="true" /><Waiting id={s.id} /></span><span>{s.label}</span></Link>
        })}
        <button type="button" className={`bn-item ${inMore ? 'active' : ''}`} aria-haspopup="dialog" onClick={() => setOpen(true)}><span className="bn-ico"><FaEllipsisH aria-hidden="true" /></span><span>More</span>{inMore && <span className="visually-hidden">, now on {label}</span>}</button>
      </nav>
      <Offcanvas show={open} onHide={() => setOpen(false)} placement="bottom" className="staff-sheet" aria-labelledby="staff-sheet-h">
        <Offcanvas.Header closeButton closeVariant="white"><Offcanvas.Title id="staff-sheet-h" as="h2" className="h5">All sections</Offcanvas.Title></Offcanvas.Header>
        <Offcanvas.Body>
          <nav aria-label="Admin sections"><Sections current={current} /></nav>
          <Foot />
        </Offcanvas.Body>
      </Offcanvas>
    </>
  )
}
