import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Container, Row, Col } from 'react-bootstrap'
import { motion } from 'framer-motion'
import { FaCheck } from 'react-icons/fa'
import EmptyState from '../components/EmptyState'
import { OrderSummary } from './Cart'
import { fill, useT } from '../context/LanguageContext'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { useCart } from '../context/CartContext'
import { useSound } from '../context/SoundContext'
import Field from '../components/Field'
import DeliveryTime from '../components/DeliveryTime'
import { slotLabel } from '../utils/slots'
import DeliveryFields from '../components/DeliveryFields'
import useApi from '../hooks/useApi'
import { api, errorText } from '../utils/api'
import { cleanField, toAddress, toValues } from '../utils/addresses'
import { validateCheckout } from '../utils/validation'
import { formatINR, pointsEarned, usablePoints, withPoints } from '../utils/pricing'
import { placeOrder, rememberGuestOrder } from '../utils/orders'
import { useCatalog } from '../context/CatalogContext'
import CheckoutSteps from '../components/CheckoutSteps'
import { downloadInvoice } from '../utils/invoice'
import Receipt from '../components/Receipt'
import StockNote, { StockStop } from '../components/StockNote'
import StickyBar from '../components/StickyBar'
import useStickyBuy from '../hooks/useStickyBuy'

const COLORS = ['#ff8fb1', '#7fdcb5', '#ffc83d', '#8e7cf0']
const CONFETTI = Array.from({ length: 30 }, (_, i) => ({
  left: `${(i * 53) % 100}%`, color: COLORS[i % 4], duration: 2.5 + ((i * 3) % 4) * 0.5, delay: (i % 7) * 0.15,
}))

const NONE = []

export default function Checkout() {
  const { lines, totals: fullTotals, coupon, blocked: short, clear, removeCoupon } = useCart()
  const { play } = useSound()
  const { user } = useAuth()
  const { refresh } = useCatalog()
  const { show } = useToast()
  const [busy, setBusy] = useState(false)
  const [formError, setFormError] = useState('')
  const attempt = useRef({ body: null, key: null })
  // no answer came back: the order may be placed and may have taken the last scoops, so sending it again must stay possible
  const [noReply, setNoReply] = useState(false)
  const blocked = short && !noReply && !busy
  const { t, tr, locale } = useT()
  const [values, setValues] = useState({ name: user?.name ?? '', phone: '', address: '', pin: '' })
  const [errors, setErrors] = useState({})
  const saved = useApi(user ? '/me/addresses' : null).data ?? NONE
  const [picked, setPicked] = useState(null) // id of a saved address, or null for the form
  const { data: times, reload: reloadSlots } = useApi('/slots', { every: 60000 })
  const openNow = times?.openNow ?? true // until we know, the server decides
  const [slot, setSlot] = useState(null) // see DeliveryTime
  const [slotError, setSlotError] = useState('')
  useEffect(() => { if (!openNow) setSlot((s) => s ?? '') }, [openNow]) // closed: "now" is not a choice
  const { data: points, reload: reloadPoints } = useApi(user ? '/me/points' : null)
  const [usePoints, setUsePoints] = useState(false)
  const usable = usablePoints(points?.balance ?? 0, fullTotals)
  const totals = usePoints ? withPoints(fullTotals, usable) : fullTotals
  const [keep, setKeep] = useState(false)
  const [label, setLabel] = useState(t('adr.home', 'Home'))
  const canSave = !!user && saved.length < 10
  const [order, setOrder] = useState(null)
  const formRef = useRef(null)
  const payRef = useRef(null)
  const errRef = useRef(null)
  const stickyOn = useStickyBuy(payRef, lines.length > 0 && !order)

  // the button can be pressed from the bottom bar, far from the message: bring the message to the reader
  useEffect(() => { if (formError) errRef.current?.scrollIntoView({ block: 'center' }) }, [formError])

  // after a reload the account arrives a moment later: fill in the name then
  useEffect(() => { if (user) setValues((v) => (v.name ? v : { ...v, name: user.name })) }, [user])

  const pick = (a) => {
    setPicked(a?.id ?? null)
    setErrors({})
    setValues(a ? toValues(a) : { name: user?.name ?? '', phone: '', address: '', pin: '' })
  }
  // start with the default address, unless the customer already typed something
  useEffect(() => { if (saved.length && picked === null && !values.phone && !values.address) pick(saved[0]) }, [saved]) // eslint-disable-line react-hooks/exhaustive-deps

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
        <p className="visually-hidden" role="status">{t('co.placedSr', 'Your order {code} has been placed.', { code: order.id })}</p>
        <p className="text-soft">{fill(order.slotStart
          ? t('co.thanksSlot', 'Thank you, {name}. Your order {code} of {total} will reach {address} ({pin}) on {when}.')
          : t('co.thanks', 'Thank you, {name}. Your order {code} of {total} will reach {address} ({pin}) in about 30 minutes.'), {
          name: order.name, code: <strong>{order.id}</strong>, total: formatINR(order.total), address: order.address, pin: order.pin,
          when: order.slotStart && <strong>{slotLabel(order.slotStart, locale)}</strong>,
        })}</p>
        {user && pointsEarned(order) > 0 && <p>{t('pts.soon', 'You get {n} scoop points when it is delivered.', { n: pointsEarned(order) })}</p>}
        <p className="small text-soft">{t('co.demo', 'This is a demo - no real payment was taken.')}</p>
        <div className="text-start mb-2"><Receipt order={order} /></div>
        <p className="small text-soft mb-4">{fill(t('co.pdf', '“Download invoice” opens your print window. Choose {pdf} to keep a copy.'), { pdf: <strong>Save as PDF</strong> })}</p>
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
        <EmptyState as="h1" art="cart" title={t('co.none', 'Nothing to check out')} text={t('co.noneText', 'Add a few scoops to your cart first.')} actionLabel={t('cart.browse', 'Browse the menu')} to="/menu" />
      </Container>
    )
  }

  const change = (e) => {
    const { name, value } = e.target
    setValues((v) => ({ ...v, [name]: cleanField(name, value) }))
    if (errors[name]) setErrors((er) => ({ ...er, [name]: undefined }))
  }

  const submit = async (e) => {
    e.preventDefault()
    if (blocked) return
    const errs = validateCheckout(values)
    setErrors(errs)
    const first = Object.keys(errs)[0]
    if (first) return formRef.current.querySelector(`[name="${first}"]`)?.focus()
    if (slot === '') {
      setSlotError(t('slot.pick', 'Please pick a delivery time.'))
      return formRef.current.querySelector('[name="slot"]:not(:disabled)')?.focus()
    }
    // no prices are sent; expectedTotal lets the server tell us if ours is out of date
    const body = {
      customerName: values.name.trim(), phone: values.phone, address: values.address.trim(), pin: values.pin,
      coupon: totals.discount ? coupon.code : null, expectedTotal: totals.total, slotStart: slot, usePoints: usePoints && usable > 0,
      items: lines.map((l) => ({ flavourId: l.id, size: l.size, qty: l.qty, toppings: l.toppings, scoops: l.scoops ?? [], ...(l.vessel ? { vessel: l.vessel } : {}) })),
    }
    // the same order sent again (double click, retry after a lost reply) reuses the key; a changed one gets a new key
    const text = JSON.stringify(body)
    if (attempt.current.body !== text) attempt.current = { body: text, key: crypto.randomUUID() }
    setBusy(true)
    setFormError('')
    try {
      const placed = await placeOrder(body, attempt.current.key)
      if (!user) rememberGuestOrder(placed.id)
      if (keep && canSave && picked === null) {
        // the order is already placed, so a problem here is only a message
        api('/me/addresses', { method: 'POST', body: toAddress(values, label.trim() || t('adr.home', 'Home'), false) }).catch((e) => show({ message: e.message }))
      }
      setOrder(placed)
      clear()
      play('success')
      window.dispatchEvent(new CustomEvent('sd:order'))
      refresh()
    } catch (err) {
      setFormError(errorText(err, tr))
      setNoReply(!err.status || err.status >= 500)
      refresh()
      if (usePoints) reloadPoints()
      if (/coupon/i.test(err.message)) removeCoupon() // it ended meanwhile: show the real total
      if (err.message.includes('delivery time')) { setSlot(''); reloadSlots() } // it just filled up, or the shop just closed
    } finally {
      setBusy(false)
    }
  }

  return (
    <Container className="py-4 py-lg-5">
      <CheckoutSteps current={2} />
      <h1 className="display-6 mb-4">{t('co.title', 'Checkout')}</h1>
      <Row className="g-4">
        <Col lg={7}>
          <form ref={formRef} id="checkout-form" className="panel" onSubmit={submit} noValidate>
            <h2 className="h5 mb-3">{t('co.details', 'Delivery details')}</h2>
            {saved.length > 0 && (
              <fieldset className="mb-3">
                <legend className="form-label fw-semibold fs-6">{t('adr.pick', 'Where should we deliver?')}</legend>
                <div className="d-grid gap-2">
                  {saved.map((a) => (
                    <label key={a.id} className="opt opt-lines"><input type="radio" name="saved-address" checked={picked === a.id} onChange={() => pick(a)} /><span><strong>{a.label}</strong><br />{a.customerName}, {a.phone}<br />{a.address}, {a.pin}</span></label>
                  ))}
                  <label className="opt opt-lines"><input type="radio" name="saved-address" checked={picked === null} onChange={() => pick(null)} /><strong>{t('adr.other', 'A different address')}</strong></label>
                </div>
              </fieldset>
            )}
            {picked === null && <>
              <DeliveryFields values={values} errors={errors} onChange={change} />
              {canSave && <>
                <label className="check-row"><input type="checkbox" className="form-check-input" checked={keep} onChange={(e) => setKeep(e.target.checked)} />{t('adr.keep', 'Save this address for next time')}</label>
                {keep && <Field id="label" label={t('adr.label', 'Address name')}><input id="label" className="form-control" maxLength={30} value={label} onChange={(e) => setLabel(e.target.value)} /></Field>}
              </>}
            </>}
            <DeliveryTime slots={times?.slots ?? NONE} openNow={openNow} value={slot} error={slotError} onChange={(v) => { setSlot(v); setSlotError('') }} />
            {usable > 0 && <label className="check-row mb-2"><input type="checkbox" className="form-check-input" checked={usePoints} onChange={(e) => setUsePoints(e.target.checked)} />{t('pts.use', 'Use {n} scoop points, save ₹{n}', { n: usable })}</label>}
            <p className="small text-soft">{t('co.pay', 'Payment: pay on delivery (demo only - no real payment).')}</p>
            {formError && <p ref={errRef} className="form-problem" role="alert">{formError}</p>}
            <StockStop blocked={blocked}> <Link to="/cart" className="alert-link">{t('cart.full', 'View full cart')}</Link></StockStop>
            <button ref={payRef} type="submit" className="btn btn-scoop btn-lg w-100 mt-3" disabled={busy || blocked}>{busy ? t('co.busy', 'Placing your order…') : `${t('co.place', 'Place order')} ${formatINR(totals.total)}`}</button>
          </form>
        </Col>
        <Col lg={5}>
          <div className="panel stick-lg">
            <h2 className="h5 mb-3">{t('co.yourOrder', 'Your order')}</h2>
            <ul className="list-unstyled mb-3">
              {lines.map((l) => <li key={l.key}><div className="d-flex justify-content-between"><span>{l.qty} × {tr(l.flavour.name)}</span><span>{formatINR(l.unit * l.qty)}</span></div>{blocked && <StockNote line={l} />}</li>)}
            </ul>
            <OrderSummary totals={totals} coupon={coupon} />
          </div>
        </Col>
      </Row>
      <StickyBar show={stickyOn} label={t('cart.total', 'Total')} amount={totals.total}>
        <button type="submit" form="checkout-form" className="btn btn-scoop" disabled={busy || blocked}>{busy ? t('co.busy', 'Placing your order…') : t('co.place', 'Place order')}</button>
      </StickyBar>
    </Container>
  )
}
