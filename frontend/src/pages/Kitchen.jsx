import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Container } from 'react-bootstrap'
import { FaBell, FaBellSlash, FaGift } from 'react-icons/fa'
import LoadError from '../components/LoadError'
import useApi from '../hooks/useApi'
import { api } from '../utils/api'
import { itemDetails, toOrder } from '../utils/orders'
import { getSize } from '../utils/pricing'
import { slotLabel } from '../utils/slots'
import { useSound } from '../context/SoundContext'
import { useToast } from '../context/ToastContext'

const MIN = 60000
const AHEAD = 45 * MIN // a booked order moves up from "Later" this long before its time
const LATE = 20 * MIN
const NEXT = { placed: { status: 'PREPARING', label: 'Start' }, preparing: { status: 'READY', label: 'Ready' }, ready: { status: 'OUT', label: 'Rider took it' } }
const STEP_BACK = { READY: 'PREPARING', OUT: 'READY' }
const SAID = { READY: 'is ready for the rider.', OUT: 'is on its way.' }
const LOOK = { placed: 'btn-scoop', preparing: 'btn-ready', ready: 'btn-outline-scoop' }

function Ticket({ order: o, now, fresh, busy, onNext }) {
  const waited = Math.max(0, Math.floor((now - o.placedAt) / MIN))
  const late = now - (o.slotStart ? Date.parse(o.slotStart) : o.placedAt + LATE) > 0
  const waitText = waited < 60 ? `${waited} min` : waited < 1440 ? `${Math.floor(waited / 60)} h ${waited % 60} min` : `${Math.floor(waited / 1440)} days`
  return (
    <li className={`ticket ${late ? 'is-late' : ''} ${fresh ? 'is-new' : ''}`}>
      <div className="ticket-top">
        <h3>{o.id}{o.sample && <span className="tag ms-2">sample</span>}</h3>
        <span className="ticket-time">{late && <strong>Late. </strong>}{o.slotStart ? `For ${slotLabel(o.slotStart)}` : `Waiting ${waitText}`}</span>
      </div>
      <ul className="list-unstyled ticket-items">
        {o.items.map((it, i) => (
          <li key={i}><strong>{it.qty} × {it.name}</strong> <span>{getSize(it.size).label}</span>{itemDetails(it) && <span className="d-block">{itemDetails(it)}</span>}</li>
        ))}
      </ul>
      {o.gift && <p className="ticket-gift"><FaGift aria-hidden="true" /> <strong>Gift.</strong> {o.gift.message ? <>Write on the card: “{o.gift.message}” From {o.gift.from}</> : <>From {o.gift.from}, no message</>}</p>}
      <button type="button" className={`btn btn-lg w-100 ${LOOK[o.status]}`} disabled={busy} onClick={() => onNext(o)}>{NEXT[o.status].label}<span className="visually-hidden"> order {o.id}</span></button>
    </li>
  )
}

/** The screen that hangs in the kitchen: open orders in big letters, one button each. For staff, so English like the admin area. */
export default function Kitchen() {
  const { data, error, reload } = useApi('/admin/kitchen', { every: 5000 })
  const { ring } = useSound()
  const { show } = useToast()
  const [soundOn, setSoundOn] = useState(false) // browsers only allow sound after a tap, so it starts off
  const [now, setNow] = useState(Date.now)
  const [fresh, setFresh] = useState([]) // codes that came in while the screen was open
  const [busy, setBusy] = useState(null)
  const known = useRef(null)
  const [lastOk, setLastOk] = useState(Date.now) // when the shop last answered

  useEffect(() => { const timer = setInterval(() => setNow(Date.now()), 5000); return () => clearInterval(timer) }, [])

  useEffect(() => {
    if (!data) return
    setLastOk(Date.now())
    const added = known.current ? data.map((o) => o.code).filter((c) => !known.current.has(c)) : []
    known.current = new Set([...(known.current ?? []), ...data.map((o) => o.code)]) // never forget: an "Undo" is not a new order
    if (!added.length) return
    setFresh((f) => [...f, ...added])
    if (soundOn) ring('order')
  }, [data]) // eslint-disable-line react-hooks/exhaustive-deps

  // keep a tablet awake, where the browser can do that
  useEffect(() => {
    let lock = null, live = true
    const ask = () => { if (document.visibilityState === 'visible') navigator.wakeLock?.request('screen').then((l) => { if (live) lock = l; else l.release() }, () => { /* battery saver */ }) }
    ask()
    document.addEventListener('visibilitychange', ask)
    return () => { live = false; document.removeEventListener('visibilitychange', ask); lock?.release() }
  }, [])

  const move = async (code, status, undo = false) => {
    setBusy(code)
    try {
      await api('/admin/orders/status', { method: 'PATCH', body: { codes: [code], status } })
      setFresh((f) => f.filter((c) => c !== code))
      if (SAID[status] && !undo) show({ message: `Order ${code} ${SAID[status]}`, actions: [{ label: 'Undo', onClick: () => move(code, STEP_BACK[status], true) }] })
    } catch (e) { show({ message: e.message }) }
    reload()
    setBusy(null)
  }

  const orders = (data ?? []).map(toOrder)
  const later = orders.filter((o) => o.status === 'placed' && o.slotStart && Date.parse(o.slotStart) - now > AHEAD)
  const groups = [['New', orders.filter((o) => o.status === 'placed' && !later.includes(o))], ['Scooping', orders.filter((o) => o.status === 'preparing')], ['Ready for pickup', orders.filter((o) => o.status === 'ready')], ['Later', later]]
  const lost = data && now - lastOk > 20000

  return (
    <Container fluid className="kitchen py-3 py-lg-4">
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-3 mb-3">
        <h1 className="mb-0 plain-title">Kitchen</h1>
        <div className="d-flex flex-wrap gap-2">
          <button type="button" className={`btn ${soundOn ? 'btn-outline-scoop' : 'btn-scoop'}`} aria-pressed={soundOn} onClick={() => { if (!soundOn) ring('order'); setSoundOn(!soundOn) }}>{soundOn ? <FaBell aria-hidden="true" /> : <FaBellSlash aria-hidden="true" />} {soundOn ? 'Sound is on' : 'Turn on the sound'}</button>
          <Link to="/admin?tab=orders" className="btn btn-outline-scoop">All orders</Link>
        </div>
      </div>
      <p className="visually-hidden" role="status">{fresh.length ? `New order ${fresh.at(-1)}` : ''}</p>
      {lost && <p className="form-problem" role="alert">No connection to the shop. New orders may be missing. Trying again…</p>}
      {error ? <LoadError error={error} onRetry={reload} /> : !data ? <div className="skeleton" style={{ height: 240 }} role="status" aria-label="Loading the orders" /> : orders.length === 0 ? (
        <p className="panel fs-4 text-center py-5">All done. New orders show up here by themselves.</p>
      ) : groups.map(([title, list]) => list.length > 0 && (
        <section key={title} className="mb-4" aria-labelledby={`k-${title.replaceAll(' ', '-')}`}>
          <h2 id={`k-${title.replaceAll(' ', '-')}`} className="h3">{title} <span className="text-soft">({list.length})</span></h2>
          <ul className="list-unstyled tickets">
            {list.map((o) => <Ticket key={o.id} order={o} now={now} fresh={fresh.includes(o.id)} busy={busy === o.id} onNext={(x) => move(x.id, NEXT[x.status].status)} />)}
          </ul>
        </section>
      ))}
    </Container>
  )
}
