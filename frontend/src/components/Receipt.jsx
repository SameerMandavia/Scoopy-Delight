import { slotLabel } from '../utils/slots'
import { formatINR, getSize } from '../utils/pricing'

/** Printable order receipt. On screen it is a normal card; `window.print()` prints only `.receipt` (see theme.css). */
export default function Receipt({ order, hiddenOnScreen = false }) {
  const items = order.items.reduce((s, i) => s + i.unit * i.qty, 0)
  const subtotal = order.subtotal ?? items
  const discount = order.discount ?? 0
  const delivery = order.delivery ?? Math.max(0, order.total - subtotal + discount + (order.pointsUsed ?? 0))
  return (
    <section className={`receipt ${hiddenOnScreen ? 'receipt-hidden' : 'panel'}`} aria-label={`Receipt for order ${order.id}`}>
      <div className="d-flex justify-content-between align-items-start gap-3 mb-2">
        <div><strong className="fs-5">Scoopy Delight</strong><div className="small text-soft">Order receipt</div></div>
        <div className="text-end small"><strong>{order.id}</strong><div>{new Date(order.placedAt).toLocaleString('en-IN')}</div></div>
      </div>
      <p className="small mb-2">{order.name}{order.phone ? ` · ${order.phone}` : ''}<br />{order.address}, PIN {order.pin}{order.slotStart && <><br />Delivery time: {slotLabel(order.slotStart)}</>}</p>
      <table className="receipt-table small w-100">
        <thead><tr><th scope="col" className="text-start">Item</th><th scope="col">Qty</th><th scope="col" className="text-end">Amount</th></tr></thead>
        <tbody>
          {order.items.map((it, i) => <tr key={i}><td>{it.name} ({getSize(it.size).label})</td><td className="text-center">{it.qty}</td><td className="text-end">{formatINR(it.unit * it.qty)}</td></tr>)}
        </tbody>
        <tfoot>
          <tr><td colSpan={2}>Items total</td><td className="text-end">{formatINR(subtotal)}</td></tr>
          {discount > 0 && <tr><td colSpan={2}>Discount{order.coupon ? ` (${order.coupon})` : ''}</td><td className="text-end">-{formatINR(discount)}</td></tr>}
          {order.pointsUsed > 0 && <tr><td colSpan={2}>Scoop points</td><td className="text-end">-{formatINR(order.pointsUsed)}</td></tr>}
          <tr><td colSpan={2}>Delivery</td><td className="text-end">{delivery === 0 ? 'FREE' : formatINR(delivery)}</td></tr>
          <tr className="fw-bold"><td colSpan={2}>Total (pay on delivery)</td><td className="text-end">{formatINR(order.total)}</td></tr>
        </tfoot>
      </table>
      <p className="small text-soft mt-2 mb-0">Demo shop. This is not a tax invoice.</p>
    </section>
  )
}
