import { useEffect } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { Offcanvas } from 'react-bootstrap'
import { FaTrash } from 'react-icons/fa'
import SafeImage from '@/shared/ui/SafeImage'
import StockNote, { StockStop } from './StockNote'
import QuantityStepper from '@/shared/ui/QuantityStepper'
import DeliveryProgress from './DeliveryProgress'
import { useCart } from './CartContext'
import { useUI } from '@/shared/context/UIContext'
import { useT } from '@/shared/context/LanguageContext'
import { useToast } from '@/shared/context/ToastContext'
import { formatINR, sizeName } from '@/shared/utils/pricing'
import { itemDetails } from '@/features/orders/orders'

export default function CartDrawer() {
  const { cartOpen, closeCart } = useUI()
  const { lines, totals, count, blocked, setQty, removeItem } = useCart()
  const { pathname } = useLocation()
  const { clear } = useToast()
  const { t, tr } = useT()

  // toasts would sit on top of the drawer's buttons, so clear them when it opens
  useEffect(() => { if (cartOpen) clear() }, [cartOpen, clear])

  useEffect(() => { closeCart() }, [pathname, closeCart])

  return (
    <Offcanvas show={cartOpen} onHide={closeCart} placement="end" className="cart-drawer" aria-labelledby="drawer-title">
      <Offcanvas.Header closeButton closeLabel={t('cart.close', 'Close cart')}>
        <Offcanvas.Title as="h2" id="drawer-title" className="h4">{t('cart.title', 'Your Cart')} {count > 0 && <span className="tag ms-1">{count}</span>}</Offcanvas.Title>
      </Offcanvas.Header>
      <Offcanvas.Body className="d-flex flex-column">
        {lines.length === 0 ? (
          <div className="empty-state my-auto">
            <h3 className="h5">{t('cart.empty', 'Your cart is empty')}</h3>
            <p className="text-soft">{t('cart.emptyText', 'Pick a scoop to get started.')}</p>
            <Link to="/menu" className="btn btn-scoop" onClick={closeCart}>{t('cart.browse', 'Browse the menu')}</Link>
          </div>
        ) : (
          <>
            <ul className="list-unstyled d-grid gap-3 flex-grow-1 mb-3 align-content-start">
              {lines.map((l) => (
                <li key={l.key} className="d-flex gap-3">
                  <SafeImage src={l.flavour.image} alt="" width={72} height={72} className="rounded-4 flex-shrink-0" style={{ width: 72, height: 72, objectFit: 'cover' }} />
                  <div className="flex-grow-1">
                    <div className="d-flex justify-content-between gap-2">
                      <strong>{tr(l.flavour.name)}</strong>
                      <button type="button" className="btn icon-btn" onClick={() => removeItem(l.key)} aria-label={t('cart.drop', 'Remove {name} ({size})', { name: tr(l.flavour.name), size: sizeName(l.size, t) })}><FaTrash aria-hidden="true" /></button>
                    </div>
                    <div className="small text-soft mb-1">
                      {[sizeName(l.size, t), itemDetails(l, tr)].filter(Boolean).join(' · ')}
                    </div>
                    <div className="d-flex justify-content-between align-items-center">
                      <QuantityStepper value={l.qty} onChange={(q) => setQty(l.key, q)} label={t('cart.qtyOf', '{name} quantity', { name: tr(l.flavour.name) })} />
                      <span className="price fs-6">{formatINR(l.unit * l.qty)}</span>
                    </div>
                    <StockNote line={l} />
                  </div>
                </li>
              ))}
            </ul>
            <div className="border-top pt-3">
              <DeliveryProgress afterDiscount={totals.afterDiscount} />
              <div className="d-flex justify-content-between my-3"><span className="fw-semibold">{t('cart.items', 'Items total')}</span><span className="price">{formatINR(totals.subtotal)}</span></div>
              <StockStop blocked={blocked} />
              <div className="d-grid gap-2 mt-3">
                {blocked
                  ? <button type="button" className="btn btn-scoop" disabled>{t('cart.go', 'Checkout')}</button>
                  : <Link to="/checkout" className="btn btn-scoop" onClick={closeCart}>{t('cart.go', 'Checkout')}</Link>}
                <Link to="/cart" className="btn btn-outline-scoop" onClick={closeCart}>{t('cart.full', 'View full cart')}</Link>
              </div>
            </div>
          </>
        )}
      </Offcanvas.Body>
    </Offcanvas>
  )
}
