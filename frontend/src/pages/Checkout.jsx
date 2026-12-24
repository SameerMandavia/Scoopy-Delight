import { useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Container, Row, Col } from 'react-bootstrap'
import { motion } from 'framer-motion'
import { FaCheck } from 'react-icons/fa'
import EmptyState from '../components/EmptyState'
import { OrderSummary } from './Cart'
import { useT } from '../context/LanguageContext'
import { useAuth } from '../context/AuthContext'
import { useCart } from '../context/CartContext'
import { useSound } from '../context/SoundContext'
import { validateCheckout } from '../utils/validation'
import { formatINR } from '../utils/pricing'
import { consumeStock } from '../data/flavours'
import { saveOrder } from '../utils/orders'
import CheckoutSteps from '../components/CheckoutSteps'
import { downloadInvoice } from '../utils/invoice'
import Receipt from '../components/Receipt'

const COLORS = ['#ff8fb1', '#7fdcb5', '#ffc83d', '#8e7cf0']
const CONFETTI = Array.from({ length: 30 }, (_, i) => ({
  left: `${(i * 53) % 100}%`, color: COLORS[i % 4], duration: 2.5 + ((i * 3) % 4) * 0.5, delay: (i % 7) * 0.15,
}))

function Field({ id, label, error, children }) {
  return (
    <div className="mb-3">
      <label htmlFor={id} className="form-label fw-semibold">{label}</label>
      {children}
      {error && <span id={`${id}-err`} className="invalid-msg" role="alert">{error}</span>}
    </div>
  )
}

export default function Checkout() {
  const { lines, totals, coupon, clear } = useCart()
  const { play } = useSound()
  const { user } = useAuth()
  const { t } = useT()
  const [values, setValues] = useState({ name: user?.name ?? '', phone: '', address: '', pin: '' })
  const [errors, setErrors] = useState({})
  const [order, setOrder] = useState(null)
  const formRef = useRef(null)

  if (order) {
    return (
      <Container className="py-5 text-center" style={{ maxWidth: 600 }}>
        <CheckoutSteps current={3} />
        {CONFETTI.map((c, i) => (
          <span key={i} className="confetti" aria-hidden="true" style={{ left: c.left, background: c.color, animationDuration: `${c.duration}s`, animationDelay: `${c.delay}s` }} />
        ))}
        <motion.div className="success-check" initial={{ scale: 0, rotate: -90 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: 'spring', stiffness: 200, damping: 12 }}>
          <FaCheck aria-hidden="true" />
        </motion.div>
        <h1 className="display-6">{t('co.placed', 'Order placed!')}</h1>
        <p className="visually-hidden" role="status">Your order {order.id} has been placed.</p>
        <p className="text-soft">Thank you, {order.name}. Your order <strong>{order.id}</strong> of {formatINR(order.total)} will reach {order.address} ({order.pin}) in about 30 minutes.</p>
        <p className="small text-soft">This is a demo - no real payment was taken.</p>
        <div className="text-start mb-2"><Receipt order={order} /></div>
        <p className="small text-soft mb-4">“Download invoice” opens your print window. Choose <strong>Save as PDF</strong> to keep a copy.</p>
        <div className="d-flex gap-2 justify-content-center flex-wrap">
          <Link to={`/track/${order.id}`} className="btn btn-scoop">{t('co.track', 'Track my order')}</Link>
          <button type="button" className="btn btn-outline-scoop" onClick={() => downloadInvoice(order)}>{t('co.invoice', 'Download invoice')}</button>
          <Link to="/menu" className="btn btn-outline-scoop">{t('co.more', 'Order more')}</Link>
        </div>
      </Container>
    )
  }

  if (lines.length === 0) {
    return (
      <Container className="py-5">
        <EmptyState as="h1" art="cart" title="Nothing to check out" text="Add a few scoops to your cart first." actionLabel="Browse the menu" to="/menu" />
      </Container>
    )
  }

  const change = (e) => {
    let { name, value } = e.target
    if (name === 'phone' || name === 'pin') value = value.replace(/\D/g, '')
    setValues((v) => ({ ...v, [name]: value }))
    if (errors[name]) setErrors((er) => ({ ...er, [name]: undefined }))
  }

  const submit = (e) => {
    e.preventDefault()
    const errs = validateCheckout(values)
    setErrors(errs)
    const first = Object.keys(errs)[0]
    if (first) return formRef.current.querySelector(`[name="${first}"]`)?.focus()
    const placed = {
      name: values.name.trim(), address: values.address.trim(), pin: values.pin,
      id: `SD${Date.now().toString().slice(-6)}`, total: totals.total, placedAt: Date.now(),
      subtotal: totals.subtotal, discount: totals.discount, delivery: totals.delivery, coupon: coupon || null,
      phone: values.phone, userId: user?.id ?? null, email: user?.email ?? null,
      items: lines.map((l) => ({ id: l.id, name: l.flavour.name, qty: l.qty, size: l.size, unit: l.unit, toppings: l.toppings, scoops: l.scoops })),
    }
    saveOrder(placed)
    consumeStock(placed.items)
    setOrder(placed)
    clear()
    play('success')
    window.dispatchEvent(new CustomEvent('sd:order'))
  }

  const props = (name) => ({
    id: name, name, value: values[name], onChange: change,
    className: `form-control ${errors[name] ? 'is-invalid' : ''}`,
    'aria-invalid': !!errors[name], 'aria-describedby': errors[name] ? `${name}-err` : undefined,
  })

  return (
    <Container className="py-4 py-lg-5">
      <CheckoutSteps current={2} />
      <h1 className="display-6 mb-4">{t('co.title', 'Checkout')}</h1>
      <Row className="g-4">
        <Col lg={7}>
          <form ref={formRef} className="panel" onSubmit={submit} noValidate>
            <h2 className="h5 mb-3">{t('co.details', 'Delivery details')}</h2>
            <Field id="name" label={t('co.name', 'Full name')} error={errors.name}><input {...props('name')} autoComplete="name" /></Field>
            <Field id="phone" label={t('co.phone', 'Mobile number')} error={errors.phone}><input {...props('phone')} type="tel" inputMode="numeric" maxLength={10} autoComplete="tel-national" placeholder="10-digit number" /></Field>
            <Field id="address" label={t('co.address', 'Delivery address')} error={errors.address}><textarea {...props('address')} rows={3} autoComplete="street-address" /></Field>
            <Field id="pin" label={t('co.pin', 'PIN code')} error={errors.pin}><input {...props('pin')} inputMode="numeric" maxLength={6} autoComplete="postal-code" placeholder="6-digit PIN" /></Field>
            <p className="small text-soft">{t('co.pay', 'Payment: pay on delivery (demo only - no real payment).')}</p>
            <button type="submit" className="btn btn-scoop btn-lg w-100">{t('co.place', 'Place order')} · {formatINR(totals.total)}</button>
          </form>
        </Col>
        <Col lg={5}>
          <div className="panel">
            <h2 className="h5 mb-3">{t('co.yourOrder', 'Your order')}</h2>
            <ul className="list-unstyled small mb-3">
              {lines.map((l) => <li key={l.key} className="d-flex justify-content-between"><span>{l.qty} × {l.flavour.name}</span><span>{formatINR(l.unit * l.qty)}</span></li>)}
            </ul>
            <OrderSummary totals={totals} coupon={coupon} />
          </div>
        </Col>
      </Row>
    </Container>
  )
}
