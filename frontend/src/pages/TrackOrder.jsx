import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Container } from 'react-bootstrap'
import { motion } from 'framer-motion'
import { FaCheck } from 'react-icons/fa'
import { useSeason } from '@/shared/context/SeasonContext'
import { guestKey, itemDetails, stageAt, STAGES, toOrder } from '../utils/orders'
import { useAuth } from '@/features/auth/AuthContext'
import useApi from '@/shared/hooks/useApi'
import LoadError from '@/shared/ui/LoadError'
import { formatINR, getSize, sizeName } from '@/shared/utils/pricing'
import { TrackSkeleton } from '@/shared/ui/Skeleton'
import { slotLabel } from '@/shared/utils/slots'
import { sundaeImage } from '../utils/sundaeImage'
import SundaeCone from '../components/SundaeCone'
import { getFlavour } from '@/shared/data/flavours'
import ShareButton from '@/shared/ui/ShareButton'
import CancelOrder from '../components/CancelOrder'
import RateOrder from '../components/RateOrder'
import { useT } from '@/shared/context/LanguageContext'
import { useSound } from '@/shared/context/SoundContext'

function Lookup({ notFound }) {
  const { t } = useT()
  const [code, setCode] = useState('')
  const navigate = useNavigate()
  return (
    <Container className="py-5" style={{ maxWidth: 520 }}>
      <h1 className="display-6 mb-3">{t('track.title', 'Track your order')}</h1>
      <form className="panel" onSubmit={(e) => { e.preventDefault(); if (code.trim()) navigate(`/track/${code.trim().toUpperCase()}`) }}>
        <label htmlFor="order-id" className="form-label fw-semibold">{t('track.number', 'Order number')}</label>
        <input id="order-id" className="form-control mb-2" placeholder={t('track.eg', 'e.g. {code}', { code: 'SD7K3M9QPA' })} value={code} onChange={(e) => setCode(e.target.value)} autoComplete="off" aria-describedby={notFound ? 'order-err' : undefined} aria-invalid={!!notFound} />
        {notFound && <p id="order-err" className="invalid-msg" role="alert">{t('track.none', 'We couldn’t find order {code}.', { code: notFound })}</p>}
        <p className="small text-soft">{t('track.where', 'The order number is on your confirmation and receipt.')}</p>
        <button type="submit" className="btn btn-scoop w-100">{t('track.button', 'Track order')}</button>
      </form>
    </Container>
  )
}

const scoopsOf = (it) => (it.scoops?.length ? it.scoops : Array(getSize(it.size).scoops).fill(it.id)).slice(0, 3)

/** One small picture per item; a tap shows that one big. One big cone at a time, because every 3D canvas costs the phone a lot. */
function OrderPicks({ items, value, onChange }) {
  const { t, tr } = useT()
  if (items.length < 2) return null
  return (
    <div className="order-picks" role="group" aria-label={t('track.items', 'Items in this order')}>
      {items.map((it, i) => (
        <button key={i} type="button" aria-pressed={i === value} onClick={() => onChange(i)} aria-label={[`${it.qty} × ${tr(it.name)}`, sizeName(it.size, t), itemDetails(it, tr)].filter(Boolean).join(', ')}>
          <img src={sundaeImage({ ...it, scoops: scoopsOf(it) })} alt="" width="60" height="60" />
          {it.qty > 1 && <span aria-hidden="true">{it.qty}×</span>}
        </button>
      ))}
    </div>
  )
}

/** One item of the order, built up as the order moves on: empty cone, scoops, toppings and a sleeve (a spoon for a cup) for the road, confetti. Decoration: the text beside it says the same. */
function OrderCone({ item: it, step }) {
  if (!it) return null
  const colors = scoopsOf(it).map((id) => getFlavour(id)?.color ?? '#f6dfa4')
  return <div className="order-cone" aria-hidden="true"><SundaeCone vessel={it.vessel} scoops={colors.length} colors={step > 0 ? colors : []} toppings={step > 1 ? it.toppings ?? [] : []} wrapped={step > 1} party={step === STAGES.length - 1} /></div>
}

export default function TrackOrder() {
  const { id } = useParams()
  const { ready, isAdmin } = useAuth() // wait, so your own order comes back with its address
  const { data, error, loading, reload } = useApi(id && ready ? `/orders/${encodeURIComponent(id)}` : null, { every: 5000 })
  const order = data ? toOrder(data) : null
  const [pick, setPick] = useState(0) // which item is shown big
  useEffect(() => setPick(0), [id])
  const { play } = useSound()
  const { t, tr, locale } = useT()
  const seasonId = useSeason().season
  const xmas = seasonId === 'christmas'
  const rainy = seasonId === 'rainy'
  const state = order ? stageAt(order) : null

  // decoration only: within a stage the rider creeps towards the next one (never reaching it); the status itself is the server's
  const [secs, setSecs] = useState(0)
  useEffect(() => {
    setSecs(0)
    if (!order?.status || state.done) return undefined
    const timer = setInterval(() => setSecs((s) => s + 1), 1000)
    return () => clearInterval(timer)
  }, [order?.status]) // eslint-disable-line react-hooks/exhaustive-deps

  // play the sound when it is delivered while you watch, not when you open an old order
  const lastStatus = useRef(null)
  useEffect(() => {
    if (lastStatus.current && lastStatus.current !== order?.status && order?.status === 'delivered') play('success')
    lastStatus.current = order?.status ?? null
  }, [order?.status]) // eslint-disable-line react-hooks/exhaustive-deps

  if (!id) return <Lookup />
  if (error?.status === 404) return <Lookup notFound={id} />
  if (error) return <Container className="py-5" style={{ maxWidth: 520 }}><LoadError error={error} onRetry={reload} /></Container>
  if (!ready || loading || !order) return <TrackSkeleton />

  const mine = !isAdmin && (!!order.userId || !!guestKey(order.id)) // the server names the account only to its owner
  if (state.cancelled) {
    const own = order.cancelledByCustomer && mine
    return (
      <Container className="py-5" style={{ maxWidth: 560 }}>
        <h1 className="display-6">{t('track.order', 'Order {code}', { code: order.id })}</h1>
        <p className="panel" role="status">{own ? t('track.cancelledYou', 'You cancelled this order. There is nothing to pay.') : order.cancelledByCustomer ? t('track.cancelledThey', 'The person who ordered cancelled this order.') : t('track.cancelled', 'This order was cancelled by the shop. Please contact us if you have questions.')}</p>
        {order.cancelledByCustomer ? <Link to="/menu" className="btn btn-scoop">{t('cart.browse', 'Browse the menu')}</Link> : <Link to="/contact" className="btn btn-scoop">{t('contact.title', 'Contact us')}</Link>}
      </Container>
    )
  }
  const stage = STAGES[state.idx]
  const received = order.gift && !order.address // somebody opened the link to a gift: do not show what it cost
  const road = state.done ? 1 : (state.idx + 0.85 * (1 - Math.exp(-secs / 20))) / (STAGES.length - 1)
  return (
    <Container className="py-4 py-lg-5" style={{ maxWidth: 720 }}>
      <section className="track-now">
        <div className="track-text">
        <h1>{t(`st.${stage.id}`, stage.label)}</h1>
        <p className="fs-5 mb-0">{t(`st.${stage.id}.t`, stage.text)}</p>
        {!state.done && <p className="mb-0"><strong>{t('track.next', 'Next:')}</strong> {t(`st.${STAGES[state.idx + 1].id}`, STAGES[state.idx + 1].label)}. {t('track.auto', 'This page updates by itself.')}</p>}
        {!state.done && order.slotStart && <p className="mb-0"><strong>{t('slot.arrives', 'Delivery time:')}</strong> {slotLabel(order.slotStart, locale)}</p>}
        <p className="visually-hidden" role="status">{t(`st.${stage.id}`, stage.label)}</p>
        <OrderPicks items={order.items} value={pick} onChange={setPick} />
        </div>
        <OrderCone key={`${order.id}-${pick}`} item={order.items[pick]} step={state.idx} />
        <div className={`track-road${xmas ? ' xmas' : rainy ? ' rainy' : ''}`} aria-hidden="true">
          <div className="track-fill" style={{ width: `${road * 100}%` }} />
          <motion.span className="track-rider" animate={{ left: `${road * 100}%` }} transition={{ type: 'spring', stiffness: 60, damping: 18 }}>
            <span className={state.done ? undefined : 'track-bob'}>{state.done ? (xmas ? '🎄' : '🏠') : (xmas ? '🛷' : rainy ? '☔🛵' : '🛵')}</span>
          </motion.span>
        </div>
        <ol className="track-steps list-unstyled" aria-label={t('track.progress', 'Order progress')}>
          {STAGES.map((s, i) => (
            <li key={s.id} className={i < state.idx ? 'done' : i === state.idx ? 'current' : ''} aria-current={i === state.idx ? 'step' : undefined}>
              <span className="dot" aria-hidden="true">{i <= state.idx ? <FaCheck /> : i + 1}</span>
              <span>{t(`st.${s.id}`, s.label)}<span className="visually-hidden">{i < state.idx ? t('steps.isDone', ' (complete)') : i === state.idx ? t('steps.isNow', ' (current)') : t('steps.isNext', ' (upcoming)')}</span></span>
            </li>
          ))}
        </ol>
      </section>

      {state.done && !state.cancelled && <RateOrder order={order} />}

      <div className="panel">
        <h2 className="h5">{t('track.order', 'Order {code}', { code: order.id })}</h2>
        <p className="text-soft mb-3">{t('track.for', 'For {name}', { name: order.name })}</p>
        {order.gift && <p className="gift-note"><strong>{t('gift.by', 'A gift from {name}', { name: order.gift.from })}</strong>{order.gift.message && <><br />“{order.gift.message}”</>}</p>}
        <ul className="list-unstyled mb-2">
          {order.items.map((it, i) => <li key={i} className="d-flex justify-content-between"><span>{it.qty} × {tr(it.name)} ({sizeName(it.size, t)}){itemDetails(it, tr) && <small className="d-block text-soft">{itemDetails(it, tr)}</small>}</span>{!received && <span>{formatINR(it.unit * it.qty)}</span>}</li>)}
          {!received && <li className="d-flex justify-content-between border-top mt-2 pt-2 fw-bold"><span>{t('cart.total', 'Total')}</span><span>{formatINR(order.total)}</span></li>}
        </ul>
        <p className="text-soft mb-0">{order.address ? t('track.to', 'Delivering to {address} ({pin}).', order) : t('track.toPin', 'Delivering to PIN {pin}. Log in to the account that ordered to see the full address.', order)}</p>
      </div>
      <div className="mt-4 d-flex gap-2 flex-wrap">{!state.done && !received && <ShareButton text={order.gift ? t('share.gift', 'I sent you ice cream from Scoopy Delight! See where it is:') : t('share.order', 'Our ice cream from Scoopy Delight is coming! See where it is:')} path={`/track/${order.id}`} />}<Link to="/menu" className="btn btn-outline-scoop">{t('co.more', 'Order more')}</Link><Link to="/track" className="btn btn-outline-scoop">{t('track.other', 'Track another order')}</Link></div>
      {mine && order.status === 'placed' && <CancelOrder key={order.id} code={order.id} onDone={reload} />}
    </Container>
  )
}
