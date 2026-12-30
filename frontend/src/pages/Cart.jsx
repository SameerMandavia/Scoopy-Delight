import { useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Container, Row, Col } from 'react-bootstrap'
import { FaTrash, FaTag } from 'react-icons/fa'
import SafeImage from '@/shared/ui/SafeImage'
import QuantityStepper from '@/shared/ui/QuantityStepper'
import EmptyState from '@/shared/ui/EmptyState'
import CheckoutSteps from '../components/CheckoutSteps'
import Recommendations from '@/features/menu/Recommendations'
import StockNote, { StockStop } from '../components/StockNote'
import StickyBar from '@/shared/ui/StickyBar'
import useStickyBuy from '@/shared/hooks/useStickyBuy'
import { BirthdayOffer } from '@/features/account/Birthday'
import DeliveryProgress from '../components/DeliveryProgress'
import { useT } from '@/shared/context/LanguageContext'
import { useCart } from '../context/CartContext'
import { formatINR, sizeName } from '@/shared/utils/pricing'
import { couponFor } from '@/shared/utils/coupons'
import { itemDetails } from '../utils/orders'

export function OrderSummary({ totals, coupon }) {
  const { t } = useT()
  const rows = [
    [t('cart.items', 'Items total'), formatINR(totals.subtotal)],
    ...(totals.discount ? [[`${t('cart.discount', 'Discount')} (${coupon.code})`, `-${formatINR(totals.discount)}`]] : []),
    ...(totals.pointsUsed ? [[t('pts.title', 'Scoop points'), `-${formatINR(totals.pointsUsed)}`]] : []),
    [t('cart.delivery', 'Delivery'), totals.delivery === 0 ? t('cart.free', 'FREE') : formatINR(totals.delivery)],
  ]
  return (
    <dl className="mb-0">
      {rows.map(([k, v]) => (
        <div className="d-flex justify-content-between mb-2" key={k}>
          <dt className="fw-normal text-soft">{k}</dt>
          <dd className="mb-0 fw-semibold">{v}</dd>
        </div>
      ))}
      <div className="d-flex justify-content-between border-top pt-3 mt-2">
        <dt className="h5 mb-0">{t('cart.total', 'Total')}</dt>
        <dd className="price fs-4 mb-0">{formatINR(totals.total)}</dd>
      </div>
    </dl>
  )
}

export default function Cart() {
  const { lines, totals, coupon, blocked, setQty, removeItem, applyCoupon, removeCoupon } = useCart()
  const [code, setCode] = useState('')
  const [msg, setMsg] = useState(null) // {ok, text}
  const payRef = useRef(null)
  const stickyOn = useStickyBuy(payRef, lines.length > 0)
  const navigate = useNavigate()
  const { t, tr } = useT()

  if (lines.length === 0) {
    return (
      <Container className="py-5">
        <EmptyState as="h1" art="cart" title={t('cart.empty', 'Your cart is empty')} text={t('cart.emptyText', "Looks like you haven't picked a scoop yet.")} actionLabel={t('cart.browse', 'Browse the menu')} to="/menu" />
      </Container>
    )
  }

  const names = couponFor(coupon, t, tr)
  const problem = totals.noMatch ? t('cart.noMatch', 'This coupon does not work for the items in your cart.') : totals.short ? t('cart.short', 'Add items worth {n} more to use this coupon.', { n: formatINR(totals.short) }) : ''
  const submitCoupon = async (e) => {
    e.preventDefault()
    if (!code.trim()) return setMsg({ ok: false, text: t('cart.codeFirst', 'Enter a coupon code first.') })
    try {
      const added = await applyCoupon(code), names = couponFor(added, t, tr)
      setMsg({ ok: true, text: names ? t('cart.appliedTo', '{p}% off {names}.', { p: added.percent, names }) : t('cart.applied', '{p}% off your items.', { p: added.percent }) })
      setCode('')
    } catch (err) { setMsg({ ok: false, text: err.message }) }
  }


  return (
    <Container className="py-4 py-lg-5">
      <CheckoutSteps current={1} />
      <h1 className="display-6 mb-4">{t('cart.title', 'Your Cart')}</h1>
      <Row className="g-4">
        <Col lg={8}>
          <ul className="list-unstyled line-list mb-0">
            {lines.map((l) => (
              <li key={l.key}>
                <div className="d-flex gap-3">
                  <Link to={l.href} className="flex-shrink-0" style={{ width: 96 }} tabIndex={-1} aria-hidden="true">
                    <SafeImage src={l.flavour.image} alt="" className="rounded-4 w-100 h-auto" style={{ aspectRatio: '1', objectFit: 'cover' }} />
                  </Link>
                  <div className="flex-grow-1 min-w-0">
                    <div className="d-flex justify-content-between gap-2">
                      <h2 className="h5 mb-1"><Link to={l.href} className="text-reset text-decoration-none">{tr(l.flavour.name)}</Link></h2>
                      <button type="button" className="btn icon-btn" onClick={() => removeItem(l.key)} aria-label={t('cart.dropFrom', 'Remove {name} ({size}) from cart', { name: tr(l.flavour.name), size: sizeName(l.size, t) })}>
                        <FaTrash aria-hidden="true" />
                      </button>
                    </div>
                    <p className="small text-soft mb-2">
                      {[sizeName(l.size, t), itemDetails(l, tr)].filter(Boolean).join(' · ')}
                    </p>
                    <div className="d-flex flex-wrap justify-content-between align-items-center gap-2">
                      <QuantityStepper value={l.qty} onChange={(q) => setQty(l.key, q)} label={t('cart.qtyOf', '{name} quantity', { name: tr(l.flavour.name) })} />
                      <div className="text-end">
                        <div className="price">{formatINR(l.unit * l.qty)}</div>
                        {l.qty > 1 && <div className="small text-soft">{t('cart.each', '{p} each', { p: formatINR(l.unit) })}</div>}
                      </div>
                    </div>
                    <StockNote line={l} />
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </Col>

        <Col lg={4}>
          <div className="panel stick-lg">
            <h2 className="h5 mb-3">{t('cart.summary', 'Order summary')}</h2>

            <BirthdayOffer />
            <form onSubmit={submitCoupon} className="mb-3" noValidate>
              <label htmlFor="coupon" className="form-label small fw-semibold"><FaTag aria-hidden="true" /> {t('cart.coupon', 'Coupon code')}</label>
              {coupon ? (
                <div className="d-flex justify-content-between align-items-center gap-2 bg-success-subtle rounded-4 p-2 ps-3">
                  <span className="text-break"><strong>{coupon.code}</strong> {t('cart.added', 'added')}{coupon.title && <span className="d-block fw-semibold">{coupon.title}</span>}{coupon.description && <span className="d-block small">{coupon.description}</span>}{names && <span className="d-block small">{t('cart.worksOn', 'Works on: {names}', { names })}</span>}</span>
                  <button type="button" className="btn btn-sm btn-outline-danger" onClick={() => { removeCoupon(); setMsg(null) }}>{t('cart.remove', 'Remove')}</button>
                </div>
              ) : (
                <div className="input-group">
                  <input id="coupon" className="form-control" style={{ borderRadius: '1rem 0 0 1rem' }} value={code} onChange={(e) => setCode(e.target.value)} autoComplete="off" aria-describedby="coupon-msg" />
                  <button className="btn btn-scoop" style={{ borderRadius: '0 1rem 1rem 0' }} type="submit">{t('cart.apply', 'Apply')}</button>
                </div>
              )}
              <span id="coupon-msg" role="status" className={`small d-block mt-1 ${msg?.ok && !problem ? 'text-success' : 'invalid-msg'}`}>{problem || tr(msg?.text)}</span>
            </form>

            <OrderSummary totals={totals} coupon={coupon} />
            <div className="mt-3"><DeliveryProgress afterDiscount={totals.afterDiscount} /></div>
            <StockStop blocked={blocked} />
            <button ref={payRef} type="button" className="btn btn-scoop btn-lg w-100 mt-3" disabled={blocked} onClick={() => navigate('/checkout')}>{t('cart.checkout', 'Proceed to Checkout')}</button>
          </div>
        </Col>
      </Row>
      <Recommendations exclude={lines.map((l) => l.id)} seeds={lines.map((l) => l.id)} title={t('cart.moreTitle', 'Add something more?')} />
      <StickyBar show={stickyOn} label={t('cart.total', 'Total')} amount={totals.total}>
        <button type="button" className="btn btn-scoop" disabled={blocked} onClick={() => navigate('/checkout')}>{t('cart.go', 'Checkout')}</button>
      </StickyBar>
    </Container>
  )
}
