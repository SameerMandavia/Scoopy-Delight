import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Container, Modal } from 'react-bootstrap'
import { FLAVOURS, LOW_STOCK, defaultPrice } from '../data/flavours'
import { useCatalog } from '../context/CatalogContext'
import { api } from '../utils/api'
import useApi from '../hooks/useApi'
import LoadError from '../components/LoadError'
import { itemDetails, STAGES, statusId, toOrder } from '../utils/orders'
import { formatINR, getSize } from '../utils/pricing'
import { slotLabel } from '../utils/slots'
import { downloadInvoice } from '../utils/invoice'
import { AdminSkeleton } from '../components/Skeleton'
import Receipt from '../components/Receipt'
import ThemedSelect from '../components/ThemedSelect'
import AdminCoupons from '../components/AdminCoupons'
import AdminMessages from '../components/AdminMessages'
import AdminShop from '../components/AdminShop'
import ThemesAdmin from '../components/ThemesAdmin'
import { useToast } from '../context/ToastContext'

const TABS = [['overview', 'Overview'], ['orders', 'Orders'], ['menu', 'Menu'], ['coupons', 'Coupons'], ['customers', 'Customers'], ['messages', 'Messages'], ['shop', 'Shop'], ['themes', 'Themes'], ['activity', 'Activity']]
const STATUS = [...STAGES.map((s) => ({ id: s.id, label: s.label })), { id: 'cancelled', label: 'Cancelled' }]
const statusOf = statusId
const STATUS_OPTS = STATUS.map((s) => ({ id: s.id, label: s.label, pill: s.id }))
const FILTER_OPTS = [{ id: 'all', label: 'All statuses' }, ...STATUS_OPTS]
export default function Admin() {
  const [params] = useSearchParams()
  const tab = TABS.some((t) => t[0] === params.get('tab')) ? params.get('tab') : 'overview'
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
  // phones: the tab row scrolls sideways, so bring the open tab into view
  const tabsRef = useRef(null)
  useEffect(() => {
    const row = tabsRef.current, on = row?.querySelector('[aria-current]')
    if (on) row.scrollLeft = on.offsetLeft - row.offsetLeft - 16
  }, [tab])
  const { data: inbox, reload: reloadInbox } = useApi('/admin/messages/open', { every: 30000 })
  const openCount = inbox?.count ?? 0
  const lowCount = FLAVOURS.filter((f) => f.stock <= LOW_STOCK).length

  return (
    <Container className="py-4 py-lg-5">
      <h1 className="display-6 mb-3 plain-title">Admin dashboard</h1>
      <nav ref={tabsRef} aria-label="Admin sections" className="admin-tabs">
        {TABS.map(([id, label]) => (
          <Link key={id} to={`/admin?tab=${id}`} className="chip text-decoration-none" aria-current={tab === id ? 'page' : undefined} data-active={tab === id}>{label}{id === 'menu' && lowCount > 0 && <span className="tab-badge" aria-label={` (${lowCount} low on stock)`}>{lowCount}</span>}{id === 'messages' && openCount > 0 && <span className="tab-badge" aria-label={` (${openCount} to answer)`}>{openCount}</span>}</Link>
        ))}
        <Link to="/kitchen" className="chip text-decoration-none">Kitchen screen</Link>
      </nav>
      {tab === 'overview' && <Overview send={send} />}
      {tab === 'orders' && <Orders send={send} />}
      {tab === 'menu' && <MenuTab />}
      {tab === 'coupons' && <AdminCoupons />}
      {tab === 'customers' && <Customers />}
      {tab === 'messages' && <AdminMessages send={send} onChange={reloadInbox} />}
      {tab === 'shop' && <AdminShop />}
      {tab === 'themes' && <ThemesAdmin log={log} />}
      {tab === 'activity' && <Activity />}
    </Container>
  )
}

function Stat({ label, value }) {
  return <div className="panel stat-card"><div className="small text-soft">{label}</div><div className="price fs-3">{value}</div></div>
}

const RANGES = [['today', 'Today'], ['7', '7 days'], ['30', '30 days'], ['all', 'All']]
const DAY = 86400000
const startOfToday = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d.getTime() }
const rangeStart = (r) => (r === 'today' ? startOfToday() : r === 'all' ? 0 : Date.now() - Number(r) * DAY)

/** Chart buckets for the selected range: 3-hour slots for today, days for 7/30, weeks for all time. */
function buckets(range, firstAt) {
  const fmt = (t, o) => new Date(t).toLocaleDateString('en-IN', o)
  if (range === 'today') { const s = startOfToday(); return Array.from({ length: 8 }, (_, i) => ({ from: s + i * 3 * 3600000, to: s + (i + 1) * 3 * 3600000, label: `${i * 3}h`, total: 0, orders: 0 })) }
  if (range === 'all') {
    const first = firstAt ? Date.parse(firstAt) : Date.now()
    const weeks = Math.min(12, Math.max(4, Math.ceil((Date.now() - first) / (7 * DAY))))
    return Array.from({ length: weeks }, (_, i) => { const to = startOfToday() + DAY - (weeks - 1 - i) * 7 * DAY; return { from: to - 7 * DAY, to, label: fmt(to - 7 * DAY, { day: 'numeric', month: 'short' }), total: 0, orders: 0 } })
  }
  const n = Number(range), end = startOfToday() + DAY
  return Array.from({ length: n }, (_, i) => { const from = end - (n - i) * DAY; return { from, to: from + DAY, label: n === 7 ? fmt(from, { weekday: 'short' }) : fmt(from, { day: 'numeric' }), total: 0, orders: 0 } })
}

const zone = () => Intl.DateTimeFormat().resolvedOptions().timeZone

function Overview({ send }) {
  const [range, setRange] = useState('7')
  const from = range === 'all' ? '' : `&from=${new Date(range === 'today' ? startOfToday() : startOfToday() - (Number(range) - 1) * DAY).toISOString()}`
  const unit = range === 'today' ? 'hour' : 'day'
  const { data, error, reload } = useApi(`/admin/reports/overview?unit=${unit}&zone=${encodeURIComponent(zone())}${from}`, { every: 15000 })
  const change = async (method, done) => { if (await send('/admin/sample-orders', { method }, done)) reload() }

  if (error) return <LoadError error={error} onRetry={reload} />
  const report = data ?? { points: [], statusCounts: {}, topFlavours: [], hasSamples: false, samplesAllowed: false, customers: 0, savings: { coupons: 0, points: 0 }, lowStock: [] }
  const count = (id) => report.statusCounts[id.toUpperCase()] ?? 0
  const orderCount = Object.values(report.statusCounts).reduce((a, b) => a + b, 0)
  const liveCount = orderCount - count('cancelled')
  const revenue = report.points.reduce((s, x) => s + x.total, 0)
  const bars = buckets(range, report.firstOrderAt)
  report.points.forEach((x) => { const at = Date.parse(x.at); const b = bars.find((k) => at >= k.from && at < k.to); if (b) { b.total += x.total; b.orders += x.orders } })
  const max = Math.max(1, ...bars.map((b) => b.total))
  const topList = report.topFlavours.map((x) => [x.name, x.sold])
  const counts = STATUS.map((s) => [s.label, s.id, count(s.id)])
  const hasSample = report.hasSamples
  const low = report.lowStock
  const { coupons, points } = report.savings
  const sold = bars.filter((b) => b.orders)
  const rangeLabel = RANGES.find((r) => r[0] === range)[1].toLowerCase()
  const dense = bars.length > 12

  return (
    <>
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
        <div role="group" aria-label="Date range" className="d-flex flex-wrap gap-2">
          {RANGES.map(([id, label]) => <button key={id} type="button" className="chip" aria-pressed={range === id} onClick={() => setRange(id)}>{label}</button>)}
        </div>
        <span className="small text-soft" role="status">{data ? `${orderCount} order${orderCount === 1 ? '' : 's'} in this range` : 'Loading…'}</span>
      </div>
      {!data ? <AdminSkeleton /> : <>
      {low.length > 0 && (
        <section className="stock-alert mb-4" aria-labelledby="low-h">
          <h2 id="low-h" className="h5">{low.length === 1 ? '1 flavour needs' : `${low.length} flavours need`} more stock</h2>
          <ul className="list-unstyled mb-2">
            {low.map((f) => <li key={f.id}><strong>{f.name}</strong> <span>{f.stock === 0 ? 'Out of stock' : `${f.stock} left${f.daysLeft === null ? '' : f.daysLeft < 1 ? ', less than a day at this speed' : `, about ${f.daysLeft} day${f.daysLeft === 1 ? '' : 's'}`}`}</span></li>)}
          </ul>
          <Link to="/admin?tab=menu" className="btn btn-outline-scoop btn-sm">Update stock</Link>
        </section>
      )}
      <div className="stat-grid mb-4">
        <Stat label="Orders" value={orderCount} />
        <Stat label="Revenue" value={formatINR(revenue)} />
        <Stat label="Customers" value={report.customers} />
        <Stat label="Average order" value={formatINR(liveCount ? Math.round(revenue / liveCount) : 0)} />
      </div>
      <div className="row g-4">
        <div className="col-lg-7">
          <section className="panel h-100" aria-labelledby="rev-h">
            <h2 id="rev-h" className="h5">Revenue, {range === 'today' ? 'today' : range === 'all' ? 'all time (weekly)' : `last ${rangeLabel}`}</h2>
            <div className="bars" role="img" aria-label={`Revenue: ${bars.filter((b) => b.total).map((b) => `${b.label} ${formatINR(b.total)}`).join(', ') || 'none in this range'}`}>
              {bars.map((b) => (
                <div key={b.from} className="bar-col">
                  <span className="bar-val">{!dense && b.total ? formatINR(b.total) : ''}</span>
                  <span className="bar" title={`${b.label}: ${formatINR(b.total)}`} style={{ height: `${(b.total / max) * 100}%` }} />
                  <span className="bar-lbl">{dense && bars.indexOf(b) % 5 !== 0 ? '' : b.label}</span>
                </div>
              ))}
            </div>
            {coupons + points > 0 && <p className="small text-soft mt-3 mb-0">Discounts given: {formatINR(coupons)} with coupons, {formatINR(points)} with points.</p>}
            {sold.length > 0 && (
              <details className="mt-2">
                <summary>Show as a table</summary>
                <table className="table table-sm mb-0"><thead><tr><th scope="col">{range === 'today' ? 'Time' : range === 'all' ? 'Week from' : 'Day'}</th><th scope="col" className="text-end">Orders</th><th scope="col" className="text-end">Revenue</th></tr></thead>
                  <tbody>{sold.map((b) => <tr key={b.from}><th scope="row" className="fw-normal">{range === 'today' ? b.label : new Date(b.from).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' })}</th><td className="text-end">{b.orders}</td><td className="text-end">{formatINR(b.total)}</td></tr>)}</tbody></table>
              </details>
            )}
          </section>
        </div>
        <div className="col-lg-5">
          <section className="panel mb-4" aria-labelledby="top-h">
            <h2 id="top-h" className="h5">Top flavours</h2>
            {topList.length ? <ol className="mb-0 ps-3">{topList.map(([n, q]) => <li key={n}><span className="d-flex justify-content-between"><span>{n}</span><strong>{q} sold</strong></span></li>)}</ol> : <p className="text-soft mb-0">No orders in this range.</p>}
          </section>
          <section className="panel" aria-labelledby="st-h">
            <h2 id="st-h" className="h5">Order status</h2>
            <ul className="list-unstyled mb-0">{counts.map(([l, id, n]) => <li key={id} className="d-flex justify-content-between align-items-center"><span className={`status-pill s-${id}`}>{l}</span><strong>{n}</strong></li>)}</ul>
          </section>
        </div>
      </div>
      <div className="mt-4 d-flex gap-2 flex-wrap align-items-center">
        {report.samplesAllowed && <button type="button" className="btn btn-outline-scoop" onClick={() => change('POST', 'Added 24 sample orders.')}>Add sample orders</button>}
        {hasSample && <button type="button" className="btn btn-outline-scoop" onClick={() => change('DELETE', 'Removed sample orders.')}>Remove sample orders</button>}
      </div>
      </>}
    </>
  )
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
  const [q, setQ] = useState('')
  const [search, setSearch] = useState('')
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
      <div className="row g-3 mb-3 align-items-end">
        <div className="col-md-6"><label htmlFor="oq" className="form-label fw-semibold">Search orders</label><input id="oq" type="search" className="form-control" placeholder="Order no., name or phone" value={q} onChange={(e) => setQ(e.target.value)} /></div>
        <div className="col-6 col-md-3"><span id="ost-l" className="form-label fw-semibold d-block">Status</span>
          <ThemedSelect id="ost" labelledBy="ost-l" value={st} options={FILTER_OPTS} onChange={(v) => { setSt(v); setPage(1); setPicked([]) }} /></div>
        <div className="col-6 col-md-3 d-grid">
          <button type="button" className="btn btn-scoop" disabled={!total} onClick={exportAll}>Export CSV</button>
        </div>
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
                      <div className="small text-soft fw-normal">{new Date(o.placedAt).toLocaleString()}</div>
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

function MenuTab() {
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
  return (
    <>
      <div className="table-responsive panel p-0">
        <table className="table admin-table at-menu align-middle mb-0">
          <caption className="visually-hidden">Menu items</caption>
          <thead><tr><th scope="col">Flavour</th><th scope="col">Price (small)</th><th scope="col">Stock</th><th scope="col">Available</th></tr></thead>
          <tbody>
            {FLAVOURS.map((f) => (
              <tr key={f.id}>
                <th scope="row"><Link to={`/menu/${f.id}`}>{f.name}</Link><div className="small text-soft fw-normal">{f.category}{f.price !== defaultPrice(f.id) && ` \u00B7 default \u20B9${defaultPrice(f.id)}`}</div></th>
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
      <button type="button" className="btn btn-outline-scoop mt-3" onClick={() => save('/admin/flavours/reset', { method: 'POST' }, 'Menu reset to defaults.')}>Reset menu to defaults</button>
    </>
  )
}

function Activity() {
  const [size, setSize] = useState(50)
  const { data, error, loading, reload } = useApi(`/admin/activity?size=${size}`)
  if (error) return <LoadError error={error} onRetry={reload} />
  if (loading) return <AdminSkeleton tab="list" />
  return (
    <>
      <p className="text-soft mb-3">{data.total} change{data.total === 1 ? '' : 's'} made in the admin area, newest first.</p>
      {data.total === 0 ? <div className="panel">Nothing yet. Change a price, stock or order status and it will show up here.</div> : (
        <ol className="list-unstyled panel activity-log mb-0">
          {data.items.map((a) => (
            <li key={a.id}><time dateTime={a.at} className="small text-soft">{new Date(a.at).toLocaleString()}</time><span><strong>{a.actor}</strong> {a.message}</span></li>
          ))}
        </ol>
      )}
      {data.items.length < data.total && size < 100 && <button type="button" className="btn btn-outline-scoop btn-sm mt-3" onClick={() => setSize(100)}>Show more</button>}
    </>
  )
}

function Customers() {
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
              <tr key={u.id}><th scope="row">{u.name}</th><td data-label="Email">{u.email}</td><td data-label="Role"><span className="tag">{u.role.toLowerCase()}</span></td><td data-label="Joined">{new Date(u.createdAt).toLocaleDateString()}</td><td data-label="Orders">{u.orders}</td></tr>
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
