import { itemDetails } from '../utils/orders'
import { slotLabel } from '@/shared/utils/slots'
import { useT } from '@/shared/context/LanguageContext'
import { formatINR, sizeName } from '@/shared/utils/pricing'

/** Printable order receipt. On screen it is a normal card; `window.print()` prints only `.receipt` (see theme.css). */
export default function Receipt({ order, hiddenOnScreen = false }) {
  const { t, tr, locale } = useT()
  const items = order.items.reduce((s, i) => s + i.unit * i.qty, 0)
  const subtotal = order.subtotal ?? items
  const discount = order.discount ?? 0
  const delivery = order.delivery ?? Math.max(0, order.total - subtotal + discount + (order.pointsUsed ?? 0))
  return (
    <section className={`receipt ${hiddenOnScreen ? 'receipt-hidden' : 'panel'}`} aria-label={t('rc.for', 'Receipt for order {code}', { code: order.id })}>
      <div className="d-flex justify-content-between align-items-start gap-3 mb-2">
        <div><strong className="fs-5">Scoopy Delight</strong><div className="small text-soft">{t('rc.title', 'Order receipt')}</div></div>
        <div className="text-end small"><strong>{order.id}</strong><div>{new Date(order.placedAt).toLocaleString(locale)}</div></div>
      </div>
      <p className="small mb-2">{order.name}{order.phone ? ` · ${order.phone}` : ''}<br />{order.address}, {t('rc.pin', 'PIN')} {order.pin}{order.slotStart && <><br />{t('slot.arrives', 'Delivery time:')} {slotLabel(order.slotStart, locale)}</>}</p>
      {order.gift && <p className="small mb-2"><strong>{t('gift.by', 'A gift from {name}', { name: order.gift.from })}</strong>{order.gift.message && <><br />“{order.gift.message}”</>}</p>}
      <table className="receipt-table small w-100">
        <thead><tr><th scope="col" className="text-start">{t('rc.item', 'Item')}</th><th scope="col">{t('rc.qty', 'Qty')}</th><th scope="col" className="text-end">{t('rc.amount', 'Amount')}</th></tr></thead>
        <tbody>
          {order.items.map((it, i) => <tr key={i}><td>{tr(it.name)} ({sizeName(it.size, t)}){itemDetails(it, tr) && <><br /><small>{itemDetails(it, tr)}</small></>}</td><td className="text-center">{it.qty}</td><td className="text-end">{formatINR(it.unit * it.qty)}</td></tr>)}
        </tbody>
        <tfoot>
          <tr><td colSpan={2}>{t('cart.items', 'Items total')}</td><td className="text-end">{formatINR(subtotal)}</td></tr>
          {discount > 0 && <tr><td colSpan={2}>{t('cart.discount', 'Discount')}{order.coupon ? ` (${order.coupon})` : ''}</td><td className="text-end">-{formatINR(discount)}</td></tr>}
          {order.pointsUsed > 0 && <tr><td colSpan={2}>{t('pts.title', 'Scoop points')}</td><td className="text-end">-{formatINR(order.pointsUsed)}</td></tr>}
          <tr><td colSpan={2}>{t('cart.delivery', 'Delivery')}</td><td className="text-end">{delivery === 0 ? t('cart.free', 'FREE') : formatINR(delivery)}</td></tr>
          <tr className="fw-bold"><td colSpan={2}>{order.gift ? t('rc.totalGift', 'Total (paid by the sender)') : t('rc.total', 'Total (pay on delivery)')}</td><td className="text-end">{formatINR(order.total)}</td></tr>
        </tfoot>
      </table>
      <p className="small text-soft mt-2 mb-0">{t('rc.note', 'This is not a tax invoice.')}</p>
    </section>
  )
}
