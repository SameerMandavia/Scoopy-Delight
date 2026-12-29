import { useEffect, useMemo, useState } from 'react'
import { Link, useLocation, useSearchParams } from 'react-router-dom'
import { Modal } from 'react-bootstrap'
import { FLAVOURS, LOW_STOCK, defaultPrice } from '../data/flavours'
import { sectionOf, TABS } from '../data/adminSections'
import { useCatalog } from '../context/CatalogContext'
import { api } from '../utils/api'
import useApi from '../hooks/useApi'
import LoadError from '../components/LoadError'
import { itemDetails, shortTime, STATUS, statusId, toOrder } from '../utils/orders'
import { formatINR, getSize } from '../utils/pricing'
import { slotLabel } from '../utils/slots'
import { downloadInvoice } from '../utils/invoice'
import StaffHead from '../components/StaffHead'
import { AdminSkeleton } from '../components/Skeleton'
import Receipt from '../components/Receipt'
import ThemedSelect from '../components/ThemedSelect'
import AdminCoupons from '../components/AdminCoupons'
import AdminMessages from '../components/AdminMessages'
import AdminOverview from '../components/AdminOverview'
import AdminShop from '../components/AdminShop'
import ThemesAdmin from '../components/ThemesAdmin'
import { useToast } from '../context/ToastContext'

const statusOf = statusId
const STATUS_OPTS = STATUS.map((s) => ({ id: s.id, label: s.label, pill: s.id }))
const FILTER_OPTS = [{ id: 'all', label: 'All statuses' }, ...STATUS_OPTS]
const zone = () => Intl.DateTimeFormat().resolvedOptions().timeZone
const BODIES = { overview: AdminOverview, orders: Orders, menu: MenuTab, coupons: AdminCoupons, customers: Customers, messages: AdminMessages, shop: AdminShop, themes: ThemesAdmin, activity: Activity }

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

const PAGE = 10

/** The server builds the file (all matching orders, not only this page). */
async function downloadCsv(query) {
  const res = await api(`/admin/orders/export?${query}&zone=${encodeURIComponent(zone())}`, { raw: true })
  const a = document.createElement('a')
  a.href = URL.createObjectURL(await res.blob())
  a.download = `scoopy-orders-${new Date().toISOString().slice(0, 10)}.csv`
  document.body.appendChild(a); a.click(); a.remove()
  setTimeout(() => URL.revokeObjectURL(a.href), 1000)
}

function Orders({ send }) {
  const [picked, setPicked] = useState([])
  const [bulk, setBulk] = useState('preparing')
  const [params] = useSearchParams()
  const asked = params.get('q') ?? '' // from a link on the Overview
  const [q, setQ] = useState(asked)
  const [search, setSearch] = useState(asked)
  const [st, setSt] = useState('all')
  const [page, setPage] = useState(1)
  const [openId, setOpenId] = useState(null)
  const { show } = useToast()
  // ask the server only when typing pauses
  useEffect(() => { const t = setTimeout(() => { setSearch(q.trim()); setPage(1); setPicked([]) }, 300); return () => clearTimeout(t) }, [q])

  const filter = `q=${encodeURIComponent(search)}${st === 'all' ? '' : `&status=${st.toUpperCase()}`}`
  const { data, error, loading, reload } = useApi(`/admin/orders?${filter}&page=${page - 1}&size=${PAGE}`, { every: 10000 })
  const shown = useMemo(() => (data?.items ?? []).map(toOrder), [data])
  const total = data?.total ?? 0
  const pages = Math.max(1, Math.ceil(total / PAGE))
  const cur = Math.min(page, pages)
  useEffect(() => { if (data && page > pages) setPage(pages) }, [data, page, pages])
  const open = shown.find((o) => o.id === openId)
  const pageIds = shown.map((o) => o.id)
  const allOnPage = pageIds.length > 0 && pageIds.every((id) => picked.includes(id))
  const toggleAll = () => setPicked((p) => (allOnPage ? p.filter((id) => !pageIds.includes(id)) : [...new Set([...p, ...pageIds])]))
  const setStatus = async (codes, status, done) => {
    const ok = await send('/admin/orders/status', { method: 'PATCH', body: { codes, status: status.toUpperCase() } }, done)
    reload()
    return ok
  }
  const applyBulk = async () => {
    const label = STATUS.find((s) => s.id === bulk).label
    if (await setStatus(picked, bulk, `${picked.length} order${picked.length === 1 ? '' : 's'} marked ${label}.`)) setPicked([])
  }
  const exportAll = () => downloadCsv(filter).then(() => show({ message: 'Orders exported to CSV.' }), (e) => show({ message: e.message }))

  return (
    <>
      <StaffHead id="orders"><button type="button" className="btn btn-outline-scoop" disabled={!total} onClick={exportAll}>Export CSV</button></StaffHead>
      <div className="tools">
        <div className="tools-wide"><label htmlFor="oq" className="form-label fw-semibold">Search orders</label><input id="oq" type="search" className="form-control" placeholder="Order no., name or phone" value={q} onChange={(e) => setQ(e.target.value)} /></div>
        <div><span id="ost-l" className="form-label fw-semibold d-block">Status</span>
          <ThemedSelect id="ost" labelledBy="ost-l" value={st} options={FILTER_OPTS} onChange={(v) => { setSt(v); setPage(1); setPicked([]) }} /></div>
      </div>
      {error ? <LoadError error={error} onRetry={reload} /> : loading && !data ? <AdminSkeleton tab="orders" /> : total === 0 ? <div className="panel">No orders match. Place one from the shop, or add sample orders on the Overview tab.</div> : (
        <>
          {picked.length > 0 && (
            <div className="bulk-bar" role="region" aria-label="Bulk actions">
              <strong>{picked.length} selected</strong>
              <span id="bulk-l" className="visually-hidden">New status for selected orders</span>
              <div className="bulk-sel"><ThemedSelect id="bulk-status" labelledBy="bulk-l" value={bulk} options={STATUS_OPTS} onChange={setBulk} /></div>
              <button type="button" className="btn btn-scoop btn-sm" onClick={applyBulk}>Apply</button>
              <button type="button" className="btn btn-outline-scoop btn-sm" onClick={() => setPicked([])}>Clear</button>
            </div>
          )}
          <div className="table-responsive panel p-0">
            <table className="table admin-table at-orders align-middle mb-0">
              <caption className="visually-hidden">Orders, page {cur} of {pages}</caption>
              <thead><tr><th scope="col" style={{ width: 44 }}><input type="checkbox" className="form-check-input" checked={allOnPage} onChange={toggleAll} aria-label="Select all orders on this page" /></th><th scope="col">Order</th><th scope="col">Customer</th><th scope="col">Items</th><th scope="col">Total</th><th scope="col">Status</th></tr></thead>
              <tbody>
                {shown.map((o) => (
                  <tr key={o.id} className={picked.includes(o.id) ? 'row-picked' : ''}>
                    <td><input type="checkbox" className="form-check-input" checked={picked.includes(o.id)} onChange={() => setPicked((p) => (p.includes(o.id) ? p.filter((x) => x !== o.id) : [...p, o.id]))} aria-label={`Select order ${o.id}`} /></td>
                    <th scope="row">
                      <button type="button" className="btn btn-link p-0 fw-semibold" onClick={() => setOpenId(o.id)} aria-haspopup="dialog" aria-label={`View details for order ${o.id}`}>{o.id}</button>
                      {o.sample && <span className="tag ms-1">sample</span>}
                      <div className="small text-soft fw-normal">{shortTime(o.placedAt)}</div>
                      {o.gift && <span className="tag ms-1">gift</span>}
                      {o.slotStart && <div className="small">Deliver {slotLabel(o.slotStart)}</div>}
                    </th>
                    <td data-label="Customer">{o.name}<div className="small text-soft">{o.phone ?? ''}</div></td>
                    <td data-label="Items">{o.items.map((i) => `${i.qty}× ${i.name}`).join(', ')}</td>
                    <td data-label="Total">{formatINR(o.total)}</td>
                    <td data-label="Status"><span className={`status-pill s-${statusOf(o)}`}>{STATUS.find((s) => s.id === statusOf(o)).label}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <nav className="d-flex align-items-center justify-content-between gap-2 mt-3" aria-label="Orders pagination">
            <button type="button" className="btn btn-outline-scoop btn-sm" disabled={cur <= 1} onClick={() => setPage(cur - 1)}>Previous</button>
            <span className="small" aria-live="polite">Page {cur} of {pages} <span className="text-soft">· {total} orders</span></span>
            <button type="button" className="btn btn-outline-scoop btn-sm" disabled={cur >= pages} onClick={() => setPage(cur + 1)}>Next</button>
          </nav>
        </>
      )}

      <Modal show={!!open} onHide={() => setOpenId(null)} centered aria-labelledby="od-title">
        {open && (
          <>
            <Modal.Header closeButton><Modal.Title as="h2" id="od-title" className="h5">Order {open.id}</Modal.Title></Modal.Header>
            <Modal.Body>
              <dl className="mb-3 small">
                <dt>Customer</dt><dd>{open.name} · {open.phone ?? 'no phone'}</dd>
                <dt>Placed</dt><dd>{new Date(open.placedAt).toLocaleString()}</dd>
                <dt>Delivery time</dt><dd>{open.slotStart ? slotLabel(open.slotStart) : 'As soon as possible'}</dd>
                {open.gift && <><dt>Gift from</dt><dd>{open.gift.from} · {open.gift.phone}. Call this number about payment, not the customer who gets the gift.</dd><dt>On the card</dt><dd>{open.gift.message ?? 'No message'}</dd></>}
                <dt>Delivery address</dt><dd className="mb-0">{open.address}, PIN {open.pin}</dd>
              </dl>
              <h3 className="h6">Items</h3>
              <ul className="list-unstyled small mb-2">
                {open.items.map((it, i) => <li key={i} className="d-flex justify-content-between"><span>{it.qty} × {it.name} ({getSize(it.size).label}){itemDetails(it) && <small className="d-block text-soft">{itemDetails(it)}</small>}</span><span>{formatINR(it.unit * it.qty)}</span></li>)}
              </ul>
              <p className="d-flex justify-content-between border-top pt-2 fw-semibold"><span>Total</span><span className="price">{formatINR(open.total)}</span></p>
              <span id="od-status-l" className="form-label fw-semibold d-block">Status</span>
              <ThemedSelect id="od-status" labelledBy="od-status-l" value={statusOf(open)} options={STATUS_OPTS} onChange={(v) => setStatus([open.id], v, `Order ${open.id} marked ${STATUS.find((s) => s.id === v).label}.`)} />
            </Modal.Body>
            <Modal.Footer>
              <button type="button" className="btn btn-outline-scoop btn-sm" onClick={() => downloadInvoice(open)}>Download invoice</button>
              <Link to={`/track/${open.id}`} className="btn btn-outline-scoop btn-sm">Open tracking page</Link>
            </Modal.Footer>
            <Receipt order={open} hiddenOnScreen />
          </>
        )}
      </Modal>
    </>
  )
}

const SHOW = [['all', 'All'], ['low', 'Low stock'], ['out', 'Not for sale']]
const fits = { all: () => true, low: (f) => f.stock <= LOW_STOCK, out: (f) => f.soldOut || f.stock === 0 }

function MenuTab() {
  const [q, setQ] = useState('')
  const [only, setOnly] = useState('all')
  const [drafts, setDrafts] = useState({})
  const { show } = useToast()
  const { refresh } = useCatalog()
  const draft = (id, field) => drafts[`${field}:${id}`]
  const setDraft = (id, field, v) => setDrafts((d) => ({ ...d, [`${field}:${id}`]: v }))
  const drop = (id, field) => setDrafts((d) => { const n = { ...d }; delete n[`${field}:${id}`]; return n })
  /** Saves one change on the server, then reloads the menu so every screen shows what was really saved. */
  const save = async (path, options, done) => {
    try {
      await api(path, options)
      await refresh()
      if (done) show({ message: done })
    } catch (e) { show({ message: e.message }) }
  }
  const patch = (f, body, done) => save(`/admin/flavours/${f.id}`, { method: 'PATCH', body }, done)
  const commit = (f, field, min, done) => {
    const raw = draft(f.id, field)
    if (raw === undefined) return
    const n = Number(raw)
    if (raw === '' || !Number.isInteger(n) || n < min || n > 9999) { show({ message: `Enter a whole-number ${field} for ${f.name}.` }); return }
    const saving = n === f[field] ? Promise.resolve() : patch(f, { [field]: n }, done?.(n))
    saving.then(() => drop(f.id, field))
  }
  const commitPrice = (f) => commit(f, 'price', 1, (n) => `${f.name} is now \u20B9${n}.`)
  const commitStock = (f) => commit(f, 'stock', 0)
  const list = FLAVOURS.filter((f) => fits[only](f) && f.name.toLowerCase().includes(q.trim().toLowerCase()))
  return (
    <>
      <StaffHead id="menu"><button type="button" className="btn btn-outline-scoop" onClick={() => { if (window.confirm('Put every price and stock number back to the first ones?')) save('/admin/flavours/reset', { method: 'POST' }, 'Menu reset to defaults.') }}>Reset menu to defaults</button></StaffHead>
      <div className="tools">
        <div className="tools-wide"><label htmlFor="mq" className="form-label fw-semibold">Search flavours</label><input id="mq" type="search" className="form-control" value={q} onChange={(e) => setQ(e.target.value)} /></div>
        <div role="group" aria-label="Show" className="segments">{SHOW.map(([id, label]) => <button key={id} type="button" aria-pressed={only === id} onClick={() => setOnly(id)}>{label}</button>)}</div>
      </div>
      {!list.length && <p className="panel">No flavours match.</p>}
      <div className="table-responsive panel p-0" hidden={!list.length}>
        <table className="table admin-table at-menu align-middle mb-0">
          <caption className="visually-hidden">Menu items</caption>
          <thead><tr><th scope="col">Flavour</th><th scope="col">Price (small)</th><th scope="col">Stock</th><th scope="col">Available</th></tr></thead>
          <tbody>
            {list.map((f) => (
              <tr key={f.id}>
                <th scope="row"><div className="at-item"><img src={f.image} alt="" width="44" height="44" className="at-pic" /><div><Link to={`/menu/${f.id}`}>{f.name}</Link><div className="small text-soft fw-normal">{f.category}{f.price !== defaultPrice(f.id) && ` \u00B7 default \u20B9${defaultPrice(f.id)}`}</div></div></div></th>
                <td data-label="Price (small)">
                  <div className="input-group input-group-sm price-input">
                    <span className="input-group-text" aria-hidden="true">{'\u20B9'}</span>
                    <input type="number" min="1" className="form-control no-spin" aria-label={`Price for ${f.name}`} value={draft(f.id, 'price') ?? f.price} onChange={(e) => setDraft(f.id, 'price', e.target.value)} onKeyDown={(e) => e.key === 'Enter' && commitPrice(f)} onBlur={() => commitPrice(f)} />
                  </div>
                </td>
                <td data-label="Stock">
                  <div className="d-flex align-items-center gap-2 flex-wrap">
                    <input type="number" min="0" className="form-control form-control-sm no-spin stock-input" aria-label={`Stock for ${f.name}`} value={draft(f.id, 'stock') ?? f.stock} onChange={(e) => setDraft(f.id, 'stock', e.target.value)} onKeyDown={(e) => e.key === 'Enter' && commitStock(f)} onBlur={() => commitStock(f)} />
                    {f.stock === 0 ? <span className="status-pill s-cancelled">Out of stock</span> : f.stock <= LOW_STOCK ? <span className="status-pill s-preparing">Low stock</span> : null}
                  </div>
                </td>
                <td data-label="Available">
                  <div className="form-check form-switch mb-0">
                    <input id={`av-${f.id}`} type="checkbox" role="switch" className="form-check-input" checked={!f.soldOut} onChange={(e) => patch(f, { soldOut: !e.target.checked })} />
                    <label htmlFor={`av-${f.id}`} className="form-check-label small">{f.soldOut ? 'Sold out' : 'In stock'}<span className="visually-hidden"> {f.name}</span></label>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="small text-soft mt-2 mb-0">Each order takes its quantity off stock, and a flavour sells out at zero. “Low stock” starts at {LOW_STOCK} or fewer.</p>
    </>
  )
}

function Activity() {
  return <><StaffHead id="activity" /><ActivityLog /></>
}

function ActivityLog() {
  const [size, setSize] = useState(50)
  const { data, error, loading, reload } = useApi(`/admin/activity?size=${size}`)
  if (error) return <LoadError error={error} onRetry={reload} />
  if (loading) return <AdminSkeleton tab="list" />
  return (
    <>
      <p className="small text-soft mb-2">{data.total} change{data.total === 1 ? '' : 's'} so far.</p>
      {data.total === 0 ? <div className="panel">Nothing yet. Change a price, stock or order status and it will show up here.</div> : (
        <ol className="list-unstyled panel activity-log mb-0">
          {data.items.map((a) => (
            <li key={a.id}><time dateTime={a.at} className="small text-soft">{shortTime(a.at)}</time><span><strong>{a.actor}</strong> {a.message}</span></li>
          ))}
        </ol>
      )}
      {data.items.length < data.total && size < 100 && <button type="button" className="btn btn-outline-scoop btn-sm mt-3" onClick={() => setSize(100)}>Show more</button>}
    </>
  )
}

function Customers() {
  return <><StaffHead id="customers" /><CustomerList /></>
}

function CustomerList() {
  const [page, setPage] = useState(0)
  const { data, error, loading, reload } = useApi(`/admin/customers?page=${page}&size=20`)
  if (error) return <LoadError error={error} onRetry={reload} />
  if (loading) return <AdminSkeleton tab="list" />
  const pages = Math.max(1, Math.ceil(data.total / data.size))
  return (
    <>
      <div className="table-responsive panel p-0">
        <table className="table admin-table at-people align-middle mb-0">
          <caption className="visually-hidden">Registered users</caption>
          <thead><tr><th scope="col">Name</th><th scope="col">Email</th><th scope="col">Role</th><th scope="col">Joined</th><th scope="col">Orders</th></tr></thead>
          <tbody>
            {data.items.map((u) => (
              <tr key={u.id}><th scope="row">{u.name}</th><td data-label="Email">{u.email}</td><td data-label="Role"><span className="tag">{u.role.toLowerCase()}</span></td><td data-label="Joined">{new Date(u.createdAt).toLocaleDateString('en-IN', { dateStyle: 'medium' })}</td><td data-label="Orders">{u.orders}</td></tr>
            ))}
          </tbody>
        </table>
      </div>
      {pages > 1 && (
        <nav className="d-flex align-items-center justify-content-between gap-2 mt-3" aria-label="Customers pagination">
          <button type="button" className="btn btn-outline-scoop btn-sm" disabled={page <= 0} onClick={() => setPage(page - 1)}>Previous</button>
          <span className="small">Page {page + 1} of {pages}</span>
          <button type="button" className="btn btn-outline-scoop btn-sm" disabled={page >= pages - 1} onClick={() => setPage(page + 1)}>Next</button>
        </nav>
      )}
    </>
  )
}
