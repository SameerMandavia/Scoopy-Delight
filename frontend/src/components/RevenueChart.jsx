import { useState } from 'react'
import { formatINR } from '../utils/pricing'

/** A round number at or above the highest bar, so that the lines read 0, half, full. */
const roundUp = (n) => {
  const step = 10 ** Math.floor(Math.log10(Math.max(n, 100)))
  return [1, 2, 4, 5, 10].map((x) => x * step).find((x) => x >= n)
}
const short = (n) => (n >= 10000 ? `₹${(n / 1000).toLocaleString('en-IN')}K` : formatINR(n))

/** One bar per time slot. Point at (or tap) a slot to read it; the table under the chart has every number. */
export default function RevenueChart({ bars }) {
  const [at, setAt] = useState(null)
  const top = roundUp(Math.max(...bars.map((b) => b.total)))
  const every = Math.ceil(bars.length / 7)
  const on = bars[at]
  return (
    <div className="chart" role="img" aria-label={`Revenue: ${bars.filter((b) => b.total).map((b) => `${b.name} ${formatINR(b.total)}`).join(', ') || 'none in this range'}`}>
      <div className="chart-axis" aria-hidden="true">{[top, top / 2, 0].map((v) => <span key={v}>{short(v)}</span>)}</div>
      <div className="chart-plot" onPointerLeave={() => setAt(null)}>
        {bars.map((b, i) => (
          <div key={b.from} className={`chart-slot ${i === at ? 'is-on' : ''}`} onPointerEnter={() => setAt(i)} onPointerDown={() => setAt(i)}>
            {b.total > 0 && <span className="chart-bar" style={{ height: `${(b.total / top) * 100}%` }} />}
          </div>
        ))}
        {on && <div className="chart-tip" style={{ left: `clamp(4.5rem, ${((at + 0.5) / bars.length) * 100}%, 100% - 4.5rem)` }}><strong>{formatINR(on.total)}</strong><span>{on.name}</span><span>{on.orders} order{on.orders === 1 ? '' : 's'}</span></div>}
      </div>
      <div className="chart-labels" aria-hidden="true">{bars.map((b, i) => <span key={b.from}>{i % every === 0 ? b.label : ''}</span>)}</div>
    </div>
  )
}
