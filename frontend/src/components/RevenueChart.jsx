import { useState } from 'react'
import { formatINR } from '@/shared/utils/pricing'

/** A round number at or above the highest bar, so that the lines read 0, half, full. */
const roundUp = (n) => {
  const step = 10 ** Math.floor(Math.log10(Math.max(n, 100)))
  return [1, 2, 4, 5, 10].map((x) => x * step).find((x) => x >= n)
}
/** The same for a number of orders: always even, because there is no half order. */
const roundOrders = (n) => (n <= 10 ? Math.max(2, n + (n % 2)) : n <= 20 ? 20 : n <= 40 ? 40 : n < 100 ? 100 : roundUp(n))
const short = (n) => (n >= 10000 ? `₹${(n / 1000).toLocaleString('en-IN')}K` : formatINR(n))

/** One bar per time slot. Point at (or tap) a slot to read it; the table under the chart has every number. */
export default function RevenueChart({ bars, of = 'total' }) {
  const [at, setAt] = useState(null)
  const money = of === 'total'
  const top = (money ? roundUp : roundOrders)(Math.max(...bars.map((b) => b[of])))
  const count = (b) => `${b.orders} order${b.orders === 1 ? '' : 's'}`
  const every = Math.ceil(bars.length / 7)
  const on = bars[at]
  return (
    <div className="chart" role="img" aria-label={`${money ? 'Revenue' : 'Orders'}: ${bars.filter((b) => b[of]).map((b) => `${b.name} ${money ? formatINR(b.total) : count(b)}`).join(', ') || 'none in this range'}`}>
      <div className="chart-axis" aria-hidden="true">{[top, top / 2, 0].map((v) => <span key={v}>{money ? short(v) : v}</span>)}</div>
      <div className="chart-plot" onPointerLeave={() => setAt(null)}>
        {bars.map((b, i) => (
          <div key={b.from} className={`chart-slot ${i === at ? 'is-on' : ''}`} onPointerEnter={() => setAt(i)} onPointerDown={() => setAt(i)}>
            {b[of] > 0 && <span className="chart-bar" style={{ height: `${(b[of] / top) * 100}%` }} />}
          </div>
        ))}
        {on && <div className="chart-tip" style={{ left: `clamp(4.5rem, ${((at + 0.5) / bars.length) * 100}%, 100% - 4.5rem)` }}><strong>{money ? formatINR(on.total) : count(on)}</strong><span>{on.name}</span><span>{money ? count(on) : formatINR(on.total)}</span></div>}
      </div>
      <div className="chart-labels" aria-hidden="true">{bars.map((b, i) => <span key={b.from}>{i % every === 0 ? b.label : ''}</span>)}</div>
    </div>
  )
}
