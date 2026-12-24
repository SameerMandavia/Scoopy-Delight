import { useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Container, Modal } from 'react-bootstrap'
import { FLAVOURS, LOW_STOCK, defaultPrice } from '../data/flavours'
import { useCatalog } from '../context/CatalogContext'
import { api } from '../utils/api'
import useApi from '../hooks/useApi'
import LoadError from '../components/LoadError'
import { toUser } from '../utils/auth'
import { listOrders, removeOrders, saveMany, stageAt, STAGES, updateOrder } from '../utils/orders'
import { formatINR, getSize } from '../utils/pricing'
import { downloadInvoice } from '../utils/invoice'
import { AdminSkeleton } from '../components/Skeleton'
import useBriefLoading from '../hooks/useBriefLoading'
import Receipt from '../components/Receipt'
import ThemedSelect from '../components/ThemedSelect'
import ThemesAdmin from '../components/ThemesAdmin'
import { useToast } from '../context/ToastContext'

const TABS = [['overview', 'Overview'], ['orders', 'Orders'], ['menu', 'Menu'], ['customers', 'Customers'], ['themes', 'Themes'], ['activity', 'Activity']]
const STATUS = [...STAGES.map((s) => ({ id: s.id, label: s.label })), { id: 'cancelled', label: 'Cancelled' }]
const statusOf = (o) => (o.status === 'cancelled' ? 'cancelled' : STAGES[stageAt(o).idx].id)
const STATUS_OPTS = STATUS.map((s) => ({ id: s.id, label: s.label, pill: s.id }))
const FILTER_OPTS = [{ id: 'all', label: 'All statuses' }, ...STATUS_OPTS]
const dayKey = (t) => new Date(t).toISOString().slice(0, 10)

function sampleOrders() {
  const names = ['Aarav', 'Diya', 'Kabir', 'Meera', 'Rohan', 'Isha', 'Vihaan', 'Anaya']
  const now = Date.now()
  return Array.from({ length: 24 }, (_, i) => {
    const f1 = FLAVOURS[(i * 3) % FLAVOURS.length], f2 = FLAVOURS[(i * 5 + 2) % FLAVOURS.length]
    const items = [{ id: f1.id, name: f1.name, qty: 1 + (i % 3), size: 'small', unit: f1.price, toppings: [], scoops: [] }, ...(i % 2 ? [{ id: f2.id, name: f2.name, qty: 1, size: 'medium', unit: f2.price + 40, toppings: [], scoops: [] }] : [])]
    const total = items.reduce((s, x) => s + x.unit * x.qty, 0) + (i % 4 === 0 ? 49 : 0)
    return { id: `SM${String(100 + i)}`, sample: true, name: names[i % names.length], address: '12 Sample Street, Demo Town', pin: '560001', phone: '9876543210', userId: null, email: null, total, items, placedAt: now - (i % 7) * 86400000 - i * 3600000, status: i % 11 === 5 ? 'cancelled' : 'delivered' }
  })
}

export default function Admin() {
  const [params] = useSearchParams()
  const tab = TABS.some((t) => t[0] === params.get('tab')) ? params.get('tab') : 'overview'
  const [rev, setRev] = useState(0)
  const bump = () => setRev((r) => r + 1)
  const orders = useMemo(() => listOrders(), [rev])
  const customers = useApi('/admin/customers?size=100')
  const users = useMemo(() => (customers.data?.items ?? []).map(toUser), [customers.data])
  const { show } = useToast()
  useCatalog()
  const log = (message) => { api('/admin/activity', { method: 'POST', body: { message } }).catch(() => show({ message: 'Saved, but the activity log could not be updated.' })); bump() }
  const lowCount = FLAVOURS.filter((f) => f.stock <= LOW_STOCK).length
  const loading = useBriefLoading(tab)

  return (
    <Container className="py-4 py-lg-5">
      <h1 className="display-6 mb-3">Admin dashboard</h1>
      <nav aria-label="Admin sections" className="d-flex flex-wrap gap-2 mb-4">
        {TABS.map(([id, label]) => (
          <Link key={id} to={`/admin?tab=${id}`} className="chip text-decoration-none" aria-current={tab === id ? 'page' : undefined} data-active={tab === id}>{label}{id === 'menu' && lowCount > 0 && <span className="tab-badge" aria-label={` (${lowCount} low on stock)`}>{lowCount}</span>}</Link>
        ))}
      </nav>
      {loading && <AdminSkeleton tab={tab} />}
      {!loading && tab === 'overview' && <Overview orders={orders} users={users} onSample={() => { saveMany(sampleOrders()); log('Added 24 sample orders'); show({ message: 'Added 24 sample orders.' }) }} onClearSample={() => { removeOrders((o) => o.sample); log('Removed sample orders') }} />}
      {!loading && tab === 'orders' && <Orders orders={orders} onChange={bump} log={log} />}
      {!loading && tab === 'menu' && <MenuTab />}
      {!loading && tab === 'customers' && (customers.error ? <LoadError error={customers.error} onRetry={customers.reload} /> : <Customers users={users} orders={orders} />)}
      {!loading && tab === 'themes' && <ThemesAdmin log={log} />}
      {!loading && tab === 'activity' && <Activity />}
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
function buckets(range, orders) {
  const fmt = (t, o) => new Date(t).toLocaleDateString('en-IN', o)
  if (range === 'today') { const s = startOfToday(); return Array.from({ length: 8 }, (_, i) => ({ from: s + i * 3 * 3600000, to: s + (i + 1) * 3 * 3600000, label: `${i * 3}h`, total: 0 })) }
  if (range === 'all') {
    const first = orders.length ? Math.min(...orders.map((o) => o.placedAt)) : Date.now()
    const weeks = Math.min(12, Math.max(4, Math.ceil((Date.now() - first) / (7 * DAY))))
    return Array.from({ length: weeks }, (_, i) => { const to = Date.now() - (weeks - 1 - i) * 7 * DAY; return { from: to - 7 * DAY, to, label: fmt(to - 7 * DAY, { day: 'numeric', month: 'short' }), total: 0 } })
  }
  const n = Number(range), end = startOfToday() + DAY
  return Array.from({ length: n }, (_, i) => { const from = end - (n - i) * DAY; return { from, to: from + DAY, label: n === 7 ? fmt(from, { weekday: 'short' }) : fmt(from, { day: 'numeric' }), total: 0 } })
}

function Overview({ orders, users, onSample, onClearSample }) {
  const [range, setRange] = useState('7')
  const inRange = orders.filter((o) => o.placedAt >= rangeStart(range))
  const live = inRange.filter((o) => statusOf(o) !== 'cancelled')
  const revenue = live.reduce((s, o) => s + o.total, 0)
  const bars = buckets(range, orders)
  live.forEach((o) => { const b = bars.find((x) => o.placedAt >= x.from && o.placedAt < x.to); if (b) b.total += o.total })
  const max = Math.max(1, ...bars.map((b) => b.total))
  const top = {}
  live.forEach((o) => o.items.forEach((it) => { top[it.name] = (top[it.name] || 0) + it.qty }))
  const topList = Object.entries(top).sort((a, b) => b[1] - a[1]).slice(0, 5)
  const counts = STATUS.map((s) => [s.label, s.id, inRange.filter((o) => statusOf(o) === s.id).length])
  const hasSample = orders.some((o) => o.sample)
  const low = FLAVOURS.filter((f) => f.stock <= LOW_STOCK).sort((a, b) => a.stock - b.stock)
  const rangeLabel = RANGES.find((r) => r[0] === range)[1].toLowerCase()
  const dense = bars.length > 12

  return (
    <>
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
        <div role="group" aria-label="Date range" className="d-flex flex-wrap gap-2">
          {RANGES.map(([id, label]) => <button key={id} type="button" className="chip" aria-pressed={range === id} onClick={() => setRange(id)}>{label}</button>)}
        </div>
        <span className="small text-soft" role="status">{inRange.length} order{inRange.length === 1 ? '' : 's'} in this range</span>
      </div>
      <div className="stat-grid mb-4">
        <Stat label="Orders" value={inRange.length} />
        <Stat label="Revenue" value={formatINR(revenue)} />
        <Stat label="Customers" value={users.filter((u) => u.role === 'customer').length} />
        <Stat label="Average order" value={formatINR(live.length ? Math.round(revenue / live.length) : 0)} />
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
          </section>
        </div>
        <div className="col-lg-5">
          <section className="panel mb-4" aria-labelledby="top-h">
            <h2 id="top-h" className="h5">Top flavours</h2>
            {topList.length ? <ol className="mb-0 ps-3">{topList.map(([n, q]) => <li key={n}>{n} <span className="text-soft">· {q} sold</span></li>)}</ol> : <p className="text-soft mb-0">No orders in this range.</p>}
          </section>
          {low.length > 0 && (
            <section className="panel mb-4" aria-labelledby="low-h">
              <h2 id="low-h" className="h5">Needs attention</h2>
              <ul className="list-unstyled mb-2">{low.map((f) => <li key={f.id} className="d-flex justify-content-between align-items-center"><span>{f.name}</span><span className={`status-pill ${f.stock === 0 ? 's-cancelled' : 's-preparing'}`}>{f.stock === 0 ? 'Out of stock' : `Low: ${f.stock} left`}</span></li>)}</ul>
              <Link to="/admin?tab=menu" className="small">Update stock</Link>
            </section>
          )}
          <section className="panel" aria-labelledby="st-h">
            <h2 id="st-h" className="h5">Order status</h2>
            <ul className="list-unstyled mb-0">{counts.map(([l, id, n]) => <li key={id} className="d-flex justify-content-between align-items-center"><span className={`status-pill s-${id}`}>{l}</span><strong>{n}</strong></li>)}</ul>
          </section>
        </div>
      </div>
      <div className="mt-4 d-flex gap-2 flex-wrap align-items-center">
        <button type="button" className="btn btn-outline-scoop" onClick={onSample}>Add sample orders</button>
        {hasSample && <button type="button" className="btn btn-outline-scoop" onClick={onClearSample}>Remove sample orders</button>}
        <span className="small text-soft">Orders are stored in this browser only (demo).</span>
      </div>
    </>
  )
}

const PAGE = 10
const csvCell = (v) => {
  let s = String(v ?? '')
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}` // stop spreadsheet formula injection
  return `"${s.replace(/"/g, '""')}"`
}
function exportCsv(rows) {
  const head = ['Order no.', 'Date', 'Customer', 'Phone', 'Items', 'Total (INR)', 'Status']
  const body = rows.map((o) => [o.id, new Date(o.placedAt).toLocaleString('en-IN'), o.name, o.phone, o.items.map((i) => `${i.qty}x ${i.name}`).join('; '), o.total, STATUS.find((s) => s.id === statusOf(o)).label])
  const blob = new Blob(['\uFEFF' + [head, ...body].map((r) => r.map(csvCell).join(',')).join('\r\n')], { type: 'text/csv;charset=utf-8' })
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = `scoopy-orders-${new Date().toISOString().slice(0, 10)}.csv`
  document.body.appendChild(a); a.click(); a.remove()
  setTimeout(() => URL.revokeObjectURL(a.href), 1000)
}

function Orders({ orders, onChange, log }) {
  const [picked, setPicked] = useState([])
  const [bulk, setBulk] = useState('preparing')
  const [q, setQ] = useState('')
  const [st, setSt] = useState('all')
  const [page, setPage] = useState(1)
  const [openId, setOpenId] = useState(null)
  const { show } = useToast()
  const rows = orders.filter((o) => (st === 'all' || statusOf(o) === st) && (!q.trim() || `${o.id} ${o.name} ${o.phone ?? ''}`.toLowerCase().includes(q.trim().toLowerCase())))
  const pages = Math.max(1, Math.ceil(rows.length / PAGE))
  const cur = Math.min(page, pages)
  const shown = rows.slice((cur - 1) * PAGE, cur * PAGE)
  const open = orders.find((o) => o.id === openId)
  const filt = (fn) => (e) => { fn(e.target.value); setPage(1); setPicked([]) }
  const pageIds = shown.map((o) => o.id)
  const allOnPage = pageIds.length > 0 && pageIds.every((id) => picked.includes(id))
  const toggleAll = () => setPicked((p) => (allOnPage ? p.filter((id) => !pageIds.includes(id)) : [...new Set([...p, ...pageIds])]))
  const applyBulk = () => {
    picked.forEach((id) => updateOrder(id, { status: bulk }))
    const label = STATUS.find((s) => s.id === bulk).label
    log(`Marked ${picked.length} order${picked.length === 1 ? '' : 's'} as ${label}: ${picked.join(', ')}`)
    show({ message: `${picked.length} order${picked.length === 1 ? '' : 's'} marked ${label}.` })
    setPicked([])
  }

  return (
    <>
      <div className="row g-3 mb-3 align-items-end">
        <div className="col-md-6"><label htmlFor="oq" className="form-label fw-semibold">Search orders</label><input id="oq" type="search" className="form-control" placeholder="Order no., name or phone" value={q} onChange={filt(setQ)} /></div>
        <div className="col-6 col-md-3"><span id="ost-l" className="form-label fw-semibold d-block">Status</span>
          <ThemedSelect id="ost" labelledBy="ost-l" value={st} options={FILTER_OPTS} onChange={(v) => { setSt(v); setPage(1); setPicked([]) }} /></div>
        <div className="col-6 col-md-3 d-grid">
          <button type="button" className="btn btn-scoop" disabled={!rows.length} onClick={() => { exportCsv(rows); show({ message: `Exported ${rows.length} order${rows.length === 1 ? '' : 's'} to CSV.` }) }}>Export CSV</button>
        </div>
      </div>
      {rows.length === 0 ? <div className="panel">No orders match. Place one from the shop, or add sample orders on the Overview tab.</div> : (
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
            <table className="table admin-table align-middle mb-0">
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
                    </th>
                    <td>{o.name}<div className="small text-soft">{o.phone ?? ''}</div></td>
                    <td className="small">{o.items.map((i) => `${i.qty}× ${i.name}`).join(', ')}</td>
                    <td>{formatINR(o.total)}</td>
                    <td><span className={`status-pill s-${statusOf(o)}`}>{STATUS.find((s) => s.id === statusOf(o)).label}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <nav className="d-flex align-items-center justify-content-between gap-2 mt-3" aria-label="Orders pagination">
            <button type="button" className="btn btn-outline-scoop btn-sm" disabled={cur <= 1} onClick={() => setPage(cur - 1)}>Previous</button>
            <span className="small" aria-live="polite">Page {cur} of {pages} <span className="text-soft">· {rows.length} orders</span></span>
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
                <dt>Customer</dt><dd>{open.name} · {open.phone ?? 'no phone'}{open.email && ` · ${open.email}`}</dd>
                <dt>Placed</dt><dd>{new Date(open.placedAt).toLocaleString()}</dd>
                <dt>Delivery address</dt><dd className="mb-0">{open.address}, PIN {open.pin}</dd>
              </dl>
              <h3 className="h6">Items</h3>
              <ul className="list-unstyled small mb-2">
                {open.items.map((it, i) => <li key={i} className="d-flex justify-content-between"><span>{it.qty} × {it.name} ({getSize(it.size).label})</span><span>{formatINR(it.unit * it.qty)}</span></li>)}
              </ul>
              <p className="d-flex justify-content-between border-top pt-2 fw-semibold"><span>Total</span><span className="price">{formatINR(open.total)}</span></p>
              <span id="od-status-l" className="form-label fw-semibold d-block">Status</span>
              <ThemedSelect id="od-status" labelledBy="od-status-l" value={statusOf(open)} options={STATUS_OPTS} onChange={(v) => { updateOrder(open.id, { status: v }); log(`Order ${open.id} marked ${STATUS.find((s) => s.id === v).label}`); show({ message: `Order ${open.id} marked ${STATUS.find((s) => s.id === v).label}.` }) }} />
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
        <table className="table admin-table align-middle mb-0">
          <caption className="visually-hidden">Menu items</caption>
          <thead><tr><th scope="col">Flavour</th><th scope="col">Price (small)</th><th scope="col">Stock</th><th scope="col">Available</th></tr></thead>
          <tbody>
            {FLAVOURS.map((f) => (
              <tr key={f.id}>
                <th scope="row"><Link to={`/menu/${f.id}`}>{f.name}</Link><div className="small text-soft fw-normal">{f.category}{f.price !== defaultPrice(f.id) && ` \u00B7 default \u20B9${defaultPrice(f.id)}`}</div></th>
                <td style={{ maxWidth: 170 }}>
                  <div className="input-group input-group-sm price-input">
                    <span className="input-group-text" aria-hidden="true">{'\u20B9'}</span>
                    <input type="number" min="1" className="form-control no-spin" aria-label={`Price for ${f.name}`} value={draft(f.id, 'price') ?? f.price} onChange={(e) => setDraft(f.id, 'price', e.target.value)} onKeyDown={(e) => e.key === 'Enter' && commitPrice(f)} onBlur={() => commitPrice(f)} />
                  </div>
                </td>
                <td>
                  <div className="d-flex align-items-center gap-2 flex-wrap">
                    <input type="number" min="0" className="form-control form-control-sm no-spin stock-input" aria-label={`Stock for ${f.name}`} value={draft(f.id, 'stock') ?? f.stock} onChange={(e) => setDraft(f.id, 'stock', e.target.value)} onKeyDown={(e) => e.key === 'Enter' && commitStock(f)} onBlur={() => commitStock(f)} />
                    {f.stock === 0 ? <span className="status-pill s-cancelled">Out of stock</span> : f.stock <= LOW_STOCK ? <span className="status-pill s-preparing">Low stock</span> : null}
                  </div>
                </td>
                <td>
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
  if (loading) return <div className="panel" role="status">Loading…</div>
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

function Customers({ users, orders }) {
  return (
    <div className="table-responsive panel p-0">
      <table className="table admin-table align-middle mb-0">
        <caption className="visually-hidden">Registered users</caption>
        <thead><tr><th scope="col">Name</th><th scope="col">Email</th><th scope="col">Role</th><th scope="col">Joined</th><th scope="col">Orders</th></tr></thead>
        <tbody>
          {users.map((u) => (
            <tr key={u.id}><th scope="row">{u.name}</th><td>{u.email}</td><td><span className="tag">{u.role}</span></td><td>{new Date(u.createdAt).toLocaleDateString()}</td><td>{orders.filter((o) => o.userId === u.id).length}</td></tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
