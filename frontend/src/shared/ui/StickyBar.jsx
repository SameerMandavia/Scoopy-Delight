import { formatINR } from '../utils/pricing'

/** Phones only: what it costs and the one next action, always in reach of the thumb. */
export default function StickyBar({ show, label, amount, children }) {
  if (!show) return null
  return (
    <div className="sticky-add d-lg-none" role="region" aria-label={label}>
      <div><div className="small text-soft">{label}</div><div className="price">{formatINR(amount)}</div></div>
      {children}
    </div>
  )
}
