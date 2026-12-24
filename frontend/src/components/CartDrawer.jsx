import { useEffect } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { Offcanvas } from 'react-bootstrap'
import { FaTrash } from 'react-icons/fa'
import SafeImage from './SafeImage'
import QuantityStepper from './QuantityStepper'
import DeliveryProgress from './DeliveryProgress'
import { useCart } from '../context/CartContext'
import { useUI } from '../context/UIContext'
import { useToast } from '../context/ToastContext'
import { TOPPINGS } from '../data/config'
import { formatINR, getSize } from '../utils/pricing'

export default function CartDrawer() {
  const { cartOpen, closeCart } = useUI()
  const { lines, totals, count, setQty, removeItem } = useCart()
  const { pathname } = useLocation()
  const { clear } = useToast()

  // toasts would sit on top of the drawer's buttons, so clear them when it opens
  useEffect(() => { if (cartOpen) clear() }, [cartOpen, clear])

  useEffect(() => { closeCart() }, [pathname, closeCart])

  return (
    <Offcanvas show={cartOpen} onHide={closeCart} placement="end" className="cart-drawer" aria-labelledby="drawer-title">
      <Offcanvas.Header closeButton closeLabel="Close cart">
        <Offcanvas.Title as="h2" id="drawer-title" className="h4">Your cart {count > 0 && <span className="tag ms-1">{count}</span>}</Offcanvas.Title>
      </Offcanvas.Header>
      <Offcanvas.Body className="d-flex flex-column">
        {lines.length === 0 ? (
          <div className="empty-state my-auto">
            <span className="big" aria-hidden="true">🛒</span>
            <h3 className="h5">Your cart is empty</h3>
            <p className="text-soft">Pick a scoop to get started.</p>
            <Link to="/menu" className="btn btn-scoop" onClick={closeCart}>Browse the menu</Link>
          </div>
        ) : (
          <>
            <ul className="list-unstyled d-grid gap-3 flex-grow-1 mb-3 align-content-start">
              {lines.map((l) => (
                <li key={l.key} className="d-flex gap-3">
                  <SafeImage src={l.flavour.image} alt="" width={72} height={72} className="rounded-4 flex-shrink-0" style={{ width: 72, height: 72, objectFit: 'cover' }} />
                  <div className="flex-grow-1">
                    <div className="d-flex justify-content-between gap-2">
                      <strong>{l.flavour.name}</strong>
                      <button type="button" className="btn btn-sm text-danger p-0" onClick={() => removeItem(l.key)} aria-label={`Remove ${l.flavour.name} (${getSize(l.size).label})`}><FaTrash aria-hidden="true" /></button>
                    </div>
                    <div className="small text-soft mb-1">
                      {l.scoopLabel && <>{l.scoopLabel} · </>}{getSize(l.size).label}{l.toppings.length > 0 && ` · ${l.toppings.map((t) => TOPPINGS.find((x) => x.id === t)?.label).join(', ')}`}
                    </div>
                    <div className="d-flex justify-content-between align-items-center">
                      <QuantityStepper value={l.qty} onChange={(q) => setQty(l.key, q)} label={`${l.flavour.name} quantity`} />
                      <span className="price fs-6">{formatINR(l.unit * l.qty)}</span>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
            <div className="border-top pt-3">
              <DeliveryProgress afterDiscount={totals.afterDiscount} />
              <div className="d-flex justify-content-between my-3"><span className="fw-semibold">Items total</span><span className="price">{formatINR(totals.subtotal)}</span></div>
              <div className="d-grid gap-2">
                <Link to="/checkout" className="btn btn-scoop" onClick={closeCart}>Checkout</Link>
                <Link to="/cart" className="btn btn-outline-scoop" onClick={closeCart}>View full cart</Link>
              </div>
            </div>
          </>
        )}
      </Offcanvas.Body>
    </Offcanvas>
  )
}
