import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Container } from 'react-bootstrap'
import { motion } from 'framer-motion'
import { FaCheck } from 'react-icons/fa'
import { useSeason } from '../context/SeasonContext'
import { getOrder, stageAt, STAGES } from '../utils/orders'
import { formatINR, getSize } from '../utils/pricing'
import { TrackSkeleton } from '../components/Skeleton'
import useBriefLoading from '../hooks/useBriefLoading'
import RateOrder from '../components/RateOrder'
import { useT } from '../context/LanguageContext'
import { useSound } from '../context/SoundContext'

function Lookup({ notFound }) {
  const { t } = useT()
  const [code, setCode] = useState('')
  const navigate = useNavigate()
  return (
    <Container className="py-5" style={{ maxWidth: 520 }}>
      <h1 className="display-6 mb-3">{t('track.title', 'Track your order')}</h1>
      <form className="panel" onSubmit={(e) => { e.preventDefault(); if (code.trim()) navigate(`/track/${code.trim().toUpperCase()}`) }}>
        <label htmlFor="order-id" className="form-label fw-semibold">{t('track.number', 'Order number')}</label>
        <input id="order-id" className="form-control mb-2" placeholder="e.g. SD123456" value={code} onChange={(e) => setCode(e.target.value)} autoComplete="off" aria-describedby={notFound ? 'order-err' : undefined} aria-invalid={!!notFound} />
        {notFound && <p id="order-err" className="invalid-msg" role="alert">We couldn’t find order {notFound} on this device.</p>}
        <p className="small text-soft">Orders are remembered on the device you placed them from.</p>
        <button type="submit" className="btn btn-scoop w-100">{t('track.button', 'Track order')}</button>
      </form>
    </Container>
  )
}

export default function TrackOrder() {
  const { id } = useParams()
  const order = id ? getOrder(id) : null
  const [now, setNow] = useState(Date.now())
  const { play } = useSound()
  const { t } = useT()
  const seasonId = useSeason().season
  const xmas = seasonId === 'christmas'
  const rainy = seasonId === 'rainy'
  const loading = useBriefLoading(id, 450)
  const state = order ? stageAt(order, now) : null

  useEffect(() => {
    if (!order || state.done) return undefined
    const t = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(t)
  }, [order, state?.done])

  const idx = state?.idx
  useEffect(() => { if (order && idx === STAGES.length - 1) play('success') }, [idx]) // eslint-disable-line react-hooks/exhaustive-deps

  if (!id) return <Lookup />
  if (loading && order) return <TrackSkeleton />
  if (!order) return <Lookup notFound={id} />

  if (state.cancelled) {
    return (
      <Container className="py-5" style={{ maxWidth: 560 }}>
        <h1 className="display-6">Order {order.id}</h1>
        <p className="panel" role="status">❌ This order was cancelled by the shop. Please contact us if you have questions.</p>
        <Link to="/contact" className="btn btn-scoop">Contact us</Link>
      </Container>
    )
  }
  const stage = STAGES[state.idx]
  const eta = Math.max(0, Math.ceil(STAGES[STAGES.length - 1].at - state.secs))
  return (
    <Container className="py-4 py-lg-5" style={{ maxWidth: 720 }}>
      <h1 className="display-6 mb-1">Order {order.id}</h1>
      <p className="text-soft">Placed for {order.name} · {formatINR(order.total)}</p>

      <div className="panel mb-4">
        <div className={`track-road${xmas ? ' xmas' : rainy ? ' rainy' : ''}`} aria-hidden="true">
          <div className="track-fill" style={{ width: `${state.progress * 100}%` }} />
          <motion.span className="track-rider" animate={{ left: `${state.progress * 100}%` }} transition={{ type: 'spring', stiffness: 60, damping: 18 }}>
            {state.done ? (xmas ? '🎄' : '🏠') : (xmas ? '🛷' : rainy ? '☔🛵' : '🛵')}
          </motion.span>
        </div>
        <p className="h5 mt-4 mb-1" role="status" aria-live="polite">{stage.emoji} {t(`st.${stage.id}`, stage.label)}</p>
        <p className="text-soft mb-0">{t(`st.${stage.id}.t`, stage.text)} {!state.done && <span>Demo ETA: about {eta}s.</span>}</p>
      </div>

      {state.done && !state.cancelled && <RateOrder order={order} />}

      <ol className="track-steps list-unstyled panel" aria-label="Order progress">
        {STAGES.map((s, i) => (
          <li key={s.id} className={i < state.idx ? 'done' : i === state.idx ? 'current' : ''} aria-current={i === state.idx ? 'step' : undefined}>
            <span className="dot" aria-hidden="true">{i <= state.idx ? <FaCheck /> : i + 1}</span>
            <span><strong>{t(`st.${s.id}`, s.label)}</strong><span className="visually-hidden">{i < state.idx ? ' (complete)' : i === state.idx ? ' (current)' : ' (upcoming)'}</span></span>
          </li>
        ))}
      </ol>

      <div className="panel">
        <h2 className="h5">Items</h2>
        <ul className="list-unstyled small mb-2">
          {order.items.map((it, i) => <li key={i} className="d-flex justify-content-between"><span>{it.qty} × {it.name} ({getSize(it.size).label})</span><span>{formatINR(it.unit * it.qty)}</span></li>)}
        </ul>
        <p className="small text-soft mb-0">Delivering to {order.address} ({order.pin}). Demo timeline: real delivery would take about 30 minutes.</p>
      </div>
      <div className="mt-4 d-flex gap-2 flex-wrap"><Link to="/menu" className="btn btn-scoop">Order more</Link><Link to="/track" className="btn btn-outline-scoop">Track another order</Link></div>
    </Container>
  )
}
