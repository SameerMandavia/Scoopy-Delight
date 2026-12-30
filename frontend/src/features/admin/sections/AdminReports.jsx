import { useState } from 'react'
import { Link } from 'react-router-dom'
import LoadError from '@/shared/ui/LoadError'
import RangePicker from '../components/RangePicker'
import RevenueChart from '../components/RevenueChart'
import StaffHead from '../components/StaffHead'
import { AdminSkeleton } from '@/shared/ui/Skeleton'
import useApi from '@/shared/hooks/useApi'
import { formatINR } from '@/shared/utils/pricing'
import { rangeStart, zone } from '../range'
import { busyDays, busyHours, hourSpan, share } from '../reports'

const orders = (n) => `${n} order${n === 1 ? '' : 's'}`

const lastDay = (at) => new Date(at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', ...(new Date(at).getFullYear() !== new Date().getFullYear() && { year: 'numeric' }) })
const FEW = 5 // rows, until somebody asks for more

function More({ rows, all, onAll }) {
  return !all && rows.length > FEW && <button type="button" className="btn btn-link" onClick={onAll}>Show all {rows.length}</button>
}

function Hours({ busy }) {
  const bars = busyHours(busy)
  const best = bars.reduce((a, b) => (b.orders > a.orders ? b : a))
  return (
    <section className="panel" aria-labelledby="hours-h">
      <h2 id="hours-h">Best hours</h2>
      <p className="rep-say">Most orders: <strong>{hourSpan(best.hour)}</strong>, {orders(best.orders)} worth {formatINR(best.total)}.</p>
      <RevenueChart bars={bars} of="orders" />
      <p className="small text-soft mt-3 mb-0">An order for a chosen time counts at that time.</p>
      <details className="mt-2">
        <summary>Show as a table</summary>
        <table className="table table-sm mb-0"><thead><tr><th scope="col">Time</th><th scope="col" className="text-end">Orders</th><th scope="col" className="text-end">Revenue</th></tr></thead>
          <tbody>{bars.filter((b) => b.orders).map((b) => <tr key={b.hour}><th scope="row" className="fw-normal">{b.name}</th><td className="text-end">{b.orders}</td><td className="text-end">{formatINR(b.total)}</td></tr>)}</tbody></table>
      </details>
    </section>
  )
}

function Days({ busy }) {
  const days = busyDays(busy)
  const most = Math.max(...days.map((d) => d.orders))
  return (
    <section className="panel" aria-labelledby="days-h">
      <h2 id="days-h">Best days</h2>
      <ol className="list-unstyled mb-0 top-list rep-days">
        {days.map((d) => <li key={d.name}><span>{d.name}</span><strong>{orders(d.orders)}<span className="text-soft fw-normal"> {formatINR(d.total)}</span></strong><span className="top-bar" aria-hidden="true"><i style={{ width: `${(d.orders / most) * 100}%` }} /></span></li>)}
      </ol>
    </section>
  )
}

function Coupons({ coupons }) {
  const [all, setAll] = useState(false)
  return (
    <section className="panel p-0" aria-labelledby="cou-h">
      <div className="panel-head"><h2 id="cou-h">What each coupon brought in</h2><Link to="/admin?tab=coupons">All coupons</Link></div>
      {!coupons.length ? <p className="text-soft px-3 pb-3 mb-0">No coupon was used in this range.</p> : (
        <table className="table rep-table mb-0">
          <thead><tr><th scope="col">Coupon</th><th scope="col">Orders</th><th scope="col">Discount given</th><th scope="col">Sales</th></tr></thead>
          <tbody>{coupons.slice(0, all ? undefined : FEW).map((c) => <tr key={c.code ?? ''}><th scope="row">{c.code ?? 'Birthday treats'}</th><td>{c.orders}</td><td>{formatINR(c.discount)}</td><td>{formatINR(c.total)}</td></tr>)}</tbody>
        </table>
      )}
      <More rows={coupons} all={all} onAll={() => setAll(true)} />
    </section>
  )
}

function Regulars({ regulars }) {
  const [all, setAll] = useState(false)
  return (
    <section className="panel p-0" aria-labelledby="reg-h">
      <div className="panel-head"><h2 id="reg-h">Customers who come back</h2></div>
      {!regulars.length ? <p className="text-soft px-3 pb-3 mb-0">Nobody has ordered twice yet.</p> : (
        <table className="table rep-table mb-0">
          <thead><tr><th scope="col">Customer</th><th scope="col">All orders</th><th scope="col">Spent</th><th scope="col">Last order</th></tr></thead>
          <tbody>{regulars.slice(0, all ? undefined : FEW).map((r, i) => <tr key={i}><th scope="row">{r.name}{!r.account && <span className="small text-soft fw-normal"> guest</span>}</th><td>{r.orders}</td><td>{formatINR(r.total)}</td><td>{lastDay(r.lastAt)}</td></tr>)}</tbody>
        </table>
      )}
      <More rows={regulars} all={all} onAll={() => setAll(true)} />
    </section>
  )
}

/** Which hours, customers and coupons bring the money in. */
export default function AdminReports() {
  const [range, setRange] = useState('30')
  const from = rangeStart(range)
  const { data, error, stale, reload } = useApi(`/admin/reports/details?zone=${zone}${from ? `&from=${new Date(from).toISOString()}` : ''}`, { every: 60000, keep: true })
  const { loyalty, busy, coupons, regulars } = data ?? {}
  const withCoupon = (coupons ?? []).reduce((s, c) => s + c.total, 0)
  return (
    <>
      <StaffHead id="reports"><RangePicker value={range} onChange={setRange} /></StaffHead>
      {error ? <LoadError error={error} onRetry={reload} /> : !data ? <AdminSkeleton /> : (
        <div className={`over list-rows ${stale ? 'is-stale' : ''}`} aria-busy={stale}>
          <dl className="panel stats">
            <div className="stat"><dt>Customers</dt><dd><span className="stat-value">{loyalty.customers}</span></dd></div>
            <div className="stat"><dt>Repeat customers</dt><dd><span className="stat-value">{loyalty.returning}</span><span className="stat-change">{share(loyalty.returning, loyalty.customers)} of all customers</span></dd></div>
            <div className="stat"><dt>Repeat sales</dt><dd><span className="stat-value">{formatINR(loyalty.returningTotal)}</span><span className="stat-change">{share(loyalty.returningTotal, loyalty.total)} of all sales</span></dd></div>
            <div className="stat"><dt>Coupon sales</dt><dd><span className="stat-value">{formatINR(withCoupon)}</span><span className="stat-change">{share(withCoupon, loyalty.total)} of all sales</span></dd></div>
          </dl>
          {busy.length > 0 ? <div className="over-grid"><Hours busy={busy} /><Days busy={busy} /></div> : <div className="panel text-soft">No orders in this range.</div>}
          <div className="rep-two"><Coupons coupons={coupons} /><Regulars regulars={regulars} /></div>
          <p className="small text-soft mb-0">A repeat customer has ordered at least twice, also before this range. A guest is known by the phone number. Cancelled orders do not count.</p>
        </div>
      )}
    </>
  )
}
