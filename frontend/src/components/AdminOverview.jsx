import { useState } from 'react'
import { Link } from 'react-router-dom'
import { FaChevronRight } from 'react-icons/fa'
import LoadError from './LoadError'
import RevenueChart from './RevenueChart'
import StaffHead from './StaffHead'
import { AdminSkeleton } from './Skeleton'
import useApi from '../hooks/useApi'
import { getFlavour } from '../data/flavours'
import { useStaff } from '../context/StaffContext'
import { shortTime, STATUS, toOrder } from '../utils/orders'
import { formatINR } from '../utils/pricing'

const RANGES = [['today', 'Today'], ['7', '7 days'], ['30', '30 days'], ['all', 'All']]
const BEFORE = { today: 'yesterday by now', 7: 'the 7 days before', 30: 'the 30 days before' }
const DAY = 86400000
const HOUR = 3600000
const MANY = 6 // low-stock rows on this page; the Menu page has them all
const EMPTY = { points: [], statusCounts: {}, topFlavours: [], hasSamples: false, samplesAllowed: false, customers: 0, savings: { coupons: 0, points: 0 }, lowStock: [] }
const startOfToday = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d.getTime() }
const zone = encodeURIComponent(Intl.DateTimeFormat().resolvedOptions().timeZone)
const many = (n, one, more = `${one}s`) => `${n} ${n === 1 ? one : more}`

/** Chart slots for the selected range: 3 hours for today, days for 7 and 30, weeks for all time. */
function buckets(range, firstAt) {
  const fmt = (t, o) => new Date(t).toLocaleDateString('en-IN', o)
  const today = startOfToday()
  const slot = (from, to, label, name) => ({ from, to, label, name, total: 0, orders: 0 })
  if (range === 'today') return Array.from({ length: 8 }, (_, i) => slot(today + i * 3 * HOUR, today + (i + 1) * 3 * HOUR, `${i * 3}:00`, `${i * 3}:00 to ${i * 3 + 3}:00`))
  if (range === 'all') {
    const weeks = Math.min(12, Math.max(4, Math.ceil((Date.now() - (firstAt ? Date.parse(firstAt) : Date.now())) / (7 * DAY))))
    return Array.from({ length: weeks }, (_, i) => { const to = today + DAY - (weeks - 1 - i) * 7 * DAY, label = fmt(to - 7 * DAY, { day: 'numeric', month: 'short' }); return slot(to - 7 * DAY, to, label, `Week from ${label}`) })
  }
  const n = Number(range)
  return Array.from({ length: n }, (_, i) => { const from = today + DAY - (n - i) * DAY; return slot(from, from + DAY, fmt(from, n === 7 ? { weekday: 'short' } : { day: 'numeric', month: 'short' }), fmt(from, { weekday: 'short', day: 'numeric', month: 'short' })) })
}

const sum = (points) => points.reduce((s, p) => ({ revenue: s.revenue + p.total, orders: s.orders + p.orders }), { revenue: 0, orders: 0 })
const average = ({ revenue, orders }) => (orders ? Math.round(revenue / orders) : 0)

function Stat({ label, value, now, before, than }) {
  const change = before ? Math.round(((now - before) / before) * 100) : null
  return (
    <div className="stat">
      <dt>{label}</dt>
      <dd>
        <span className="stat-value">{value}</span>
        <span className={`stat-change ${change > 0 ? 'is-up' : change < 0 ? 'is-down' : ''}`}>{change !== null && <>{change === 0 ? 'Same as' : <><strong>{Math.abs(change)}% {change > 0 ? 'more' : 'less'}</strong> than</>} {than}</>}</span>
      </dd>
    </div>
  )
}

/** What somebody has to do now. Nothing to do: nothing shown. */
function Waiting() {
  const { kitchen, messages, menu } = useStaff().waiting
  const jobs = [
    [kitchen, `new ${kitchen === 1 ? 'order' : 'orders'} to start`, '/kitchen'],
    [messages, `${messages === 1 ? 'message' : 'messages'} to answer`, '/admin?tab=messages'],
    [menu, `${menu === 1 ? 'flavour' : 'flavours'} low on stock`, '/admin?tab=menu'],
  ].filter(([n]) => n > 0)
  if (!jobs.length) return null
  return (
    <section className="todo" aria-label="Waiting for you">
      {jobs.map(([n, what, to]) => <Link key={to} to={to}><strong>{n}</strong><span>{what}</span><FaChevronRight aria-hidden="true" /></Link>)}
    </section>
  )
}

function Recent() {
  const { data } = useApi('/admin/orders?q=&page=0&size=5', { every: 15000 })
  const orders = (data?.items ?? []).map(toOrder)
  return (
    <section className="panel p-0" aria-labelledby="new-h">
      <div className="panel-head"><h2 id="new-h">Latest orders</h2><Link to="/admin?tab=orders">All orders</Link></div>
      {data && !orders.length ? <p className="text-soft px-3 pb-3 mb-0">No orders yet.</p> : (
        <ul className="list-unstyled mb-0 latest">
          {orders.map((o) => (
            <li key={o.id}>
              <span><Link to={`/admin?tab=orders&q=${o.id}`} className="fw-semibold">{o.id}</Link><span className="small text-soft d-block">{shortTime(o.placedAt)}</span></span>
              <span className="latest-who">{o.name}<span className="small text-soft d-block">{many(o.items.reduce((n, i) => n + i.qty, 0), 'item')}</span></span>
              <strong>{formatINR(o.total)}</strong>
              <span className={`status-pill s-${o.status}`}>{STATUS.find((s) => s.id === o.status).label}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

function stockLeft({ stock, daysLeft }) {
  if (stock === 0) return 'Out of stock'
  if (daysLeft === null) return `${stock} left`
  return `${stock} left, ${daysLeft < 1 ? 'less than a day' : `about ${many(daysLeft, 'day')}`}`
}

export default function AdminOverview({ send }) {
  const [asked, setRange] = useState('7')
  const [view, setView] = useState(null) // the numbers on screen and the range they belong to
  const span = asked === 'today' ? DAY : Number(asked) * DAY
  const from = asked === 'all' ? 0 : startOfToday() + DAY - span
  const report = (start, unit) => `/admin/reports/overview?unit=${unit}&zone=${zone}${start ? `&from=${new Date(start).toISOString()}` : ''}`
  const { data: answer, error, reload } = useApi(report(from, asked === 'today' ? 'hour' : 'day'), { every: 15000 })
  const { data: older, error: noOlder } = useApi(from ? report(from - span, 'hour') : null)
  const change = async (method, done) => { if (await send('/admin/sample-orders', { method }, done)) reload() }

  // both answers first, so nothing on the page changes twice
  if (answer && (!from || older || noOlder) && (view?.data !== answer || view.older !== older || view.range !== asked)) setView({ data: answer, older, range: asked })
  const { data, older: past, range } = view ?? { data: null, range: asked }
  const waiting = range !== asked
  const { points, statusCounts, topFlavours, hasSamples, samplesAllowed, customers, savings, lowStock, firstOrderAt } = data ?? EMPTY
  const counts = STATUS.map((s) => ({ ...s, n: statusCounts[s.id.toUpperCase()] ?? 0 }))
  const all = counts.reduce((n, s) => n + s.n, 0)
  const now = sum(points)
  const before = sum((past?.points ?? []).filter((p) => Date.parse(p.at) < Date.now() - (range === 'today' ? DAY : Number(range) * DAY))) // the same part of the time before, so a day that has just begun is not compared with a full one
  const bars = buckets(range, firstOrderAt)
  points.forEach((p) => { const at = Date.parse(p.at), b = bars.find((k) => at >= k.from && at < k.to); if (b) { b.total += p.total; b.orders += p.orders } })
  const sold = bars.filter((b) => b.orders)
  const most = topFlavours[0]?.sold
  const than = BEFORE[range]

  return (
    <>
      <StaffHead id="overview">
        <div role="group" aria-label="Date range" className="segments">
          {RANGES.map(([id, label]) => <button key={id} type="button" aria-pressed={asked === id} onClick={() => setRange(id)}>{label}</button>)}
        </div>
      </StaffHead>
      {error ? <LoadError error={error} onRetry={reload} /> : !data ? <AdminSkeleton /> : (
        <div className="over">
          <Waiting />
          <dl className={`panel stats list-rows ${waiting ? 'is-stale' : ''}`}>
            <Stat label="Revenue" value={formatINR(now.revenue)} now={now.revenue} before={before.revenue} than={than} />
            <Stat label="Orders" value={now.orders} now={now.orders} before={before.orders} than={than} />
            <Stat label="Average order" value={formatINR(average(now))} now={average(now)} before={average(before)} than={than} />
            <Stat label="Customer accounts" value={customers} />
          </dl>
          <div className={`over-grid list-rows ${waiting ? 'is-stale' : ''}`} aria-busy={waiting}>
            <section className="panel" aria-labelledby="rev-h">
              <h2 id="rev-h">Revenue {range === 'today' ? 'today' : range === 'all' ? 'by week' : 'by day'}</h2>
              <RevenueChart bars={bars} />
              {savings.coupons + savings.points > 0 && <p className="small text-soft mt-3 mb-0">Discounts given: {formatINR(savings.coupons)} with coupons, {formatINR(savings.points)} with points.</p>}
              {sold.length > 0 && (
                <details className="mt-2">
                  <summary>Show as a table</summary>
                  <table className="table table-sm mb-0"><thead><tr><th scope="col">{range === 'today' ? 'Time' : range === 'all' ? 'Week' : 'Day'}</th><th scope="col" className="text-end">Orders</th><th scope="col" className="text-end">Revenue</th></tr></thead>
                    <tbody>{sold.map((b) => <tr key={b.from}><th scope="row" className="fw-normal">{b.name}</th><td className="text-end">{b.orders}</td><td className="text-end">{formatINR(b.total)}</td></tr>)}</tbody></table>
                </details>
              )}
            </section>
            <section className="panel" aria-labelledby="top-h">
              <h2 id="top-h">Top flavours</h2>
              {topFlavours.length ? (
                <ol className="list-unstyled mb-0 top-list">
                  {topFlavours.map((f) => <li key={f.name}><span>{f.name}</span><strong>{f.sold} sold</strong><span className="top-bar" aria-hidden="true"><i style={{ width: `${(f.sold / most) * 100}%` }} /></span></li>)}
                </ol>
              ) : <p className="text-soft mb-0">No orders in this range.</p>}
            </section>
            <Recent />
            <div className="over-side">
              {lowStock.length > 0 && (
                <section className="panel" aria-labelledby="low-h">
                  <h2 id="low-h">Running low</h2>
                  <ul className="list-unstyled mb-2 low-list">
                    {lowStock.slice(0, MANY).map((f) => <li key={f.id}><img src={getFlavour(f.id)?.image} alt="" width="36" height="36" /><span><strong>{f.name}</strong><span className="small d-block">{stockLeft(f)}</span></span></li>)}
                  </ul>
                  <Link to="/admin?tab=menu">{lowStock.length > MANY ? `Update stock (${lowStock.length} flavours)` : 'Update stock'}</Link>
                </section>
              )}
              <section className="panel" aria-labelledby="st-h">
                <h2 id="st-h">Order status</h2>
                <p className="small text-soft mb-2" role="status">{many(all, 'order')} in this range</p>
                <ul className="list-unstyled mb-0 status-list">{counts.map(({ label, id, n }) => <li key={id} className={n ? '' : 'is-zero'}><span className={`tsel-dot s-${id}`} aria-hidden="true" /><span>{label}</span><strong>{n}</strong></li>)}</ul>
              </section>
            </div>
          </div>
          {(samplesAllowed || hasSamples) && (
            <div className="d-flex gap-2 flex-wrap">
              {samplesAllowed && <button type="button" className="btn btn-outline-scoop" onClick={() => change('POST', 'Added 24 sample orders.')}>Add sample orders</button>}
              {hasSamples && <button type="button" className="btn btn-outline-scoop" onClick={() => change('DELETE', 'Removed sample orders.')}>Remove sample orders</button>}
            </div>
          )}
        </div>
      )}
    </>
  )
}
