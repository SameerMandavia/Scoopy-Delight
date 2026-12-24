import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Container } from 'react-bootstrap'
import { useAuth } from '../context/AuthContext'
import { useCart } from '../context/CartContext'
import { useToast } from '../context/ToastContext'
import { stageAt, STAGES, toOrder } from '../utils/orders'
import useApi from '../hooks/useApi'
import LoadError from '../components/LoadError'
import { formatINR, getSize } from '../utils/pricing'
import { getFlavour } from '../data/flavours'

export default function Account() {
  const { user, isAdmin, logout } = useAuth()
  const { addItem } = useCart()
  const { show } = useToast()
  const navigate = useNavigate()
  const [size, setSize] = useState(10)
  const { data, error, loading, reload } = useApi(isAdmin ? null : `/orders/mine?size=${size}`, { every: 15000 })
  // while "show more" loads, keep the list already on screen
  const [kept, setKept] = useState(null)
  if (data && data !== kept) setKept(data)
  const shown = data ?? kept
  const orders = (shown?.items ?? []).map(toOrder)

  const reorder = (o) => {
    let added = 0
    o.items.forEach((it) => {
      const f = it.id && getFlavour(it.id)
      if (f && !f.soldOut) { addItem(it.id, it.size, it.toppings ?? [], it.qty, it.scoops ?? []); added++ }
    })
    show({ message: added ? `Added ${added} item${added > 1 ? 's' : ''} from ${o.id} to your cart.` : 'Those items are not available to reorder.', actions: added ? [{ label: 'View cart', onClick: () => navigate('/cart') }] : [] })
  }

  return (
    <Container className="py-4 py-lg-5" style={{ maxWidth: 820 }}>
      <div className="d-flex flex-wrap justify-content-between align-items-start gap-3 mb-4">
        <div>
          <h1 className="display-6 mb-1">Hi, {user.name.split(' ')[0]}!</h1>
          <p className="text-soft mb-0">{user.email} · {isAdmin ? 'Admin' : 'Customer'}</p>
        </div>
        <div className="d-flex gap-2 flex-wrap">
          {isAdmin && <Link to="/admin" className="btn btn-scoop">Admin dashboard</Link>}
          <button type="button" className="btn btn-outline-scoop" onClick={() => { navigate('/'); logout() }}>Log out</button>
        </div>
      </div>
      {isAdmin ? (
        <div className="panel">Admin accounts manage the shop and don’t place orders. Use the <Link to="/admin">dashboard</Link> to review orders, update the menu and see customers.</div>
      ) : (<>
      <h2 className="h4">Your orders</h2>
      {error ? <LoadError error={error} onRetry={reload} /> : loading && !shown ? <div className="panel" role="status">Loading your orders…</div> : orders.length === 0 ? (
        <div className="panel">No orders yet. <Link to="/menu">Browse the menu</Link> and place your first one!</div>
      ) : (
        <ul className="list-unstyled d-grid gap-3">
          {orders.map((o) => {
            const st = stageAt(o)
            return (
              <li key={o.id} className="panel">
                <div className="d-flex flex-wrap justify-content-between gap-2">
                  <strong>{o.id}</strong>
                  <span className="tag">{st.cancelled ? 'Cancelled' : STAGES[st.idx].label}</span>
                </div>
                <p className="small text-soft mb-2">{new Date(o.placedAt).toLocaleString()} · {formatINR(o.total)}</p>
                <ul className="small ps-3 mb-3">{o.items.map((it, i) => <li key={i}>{it.qty} × {it.name} ({getSize(it.size).label})</li>)}</ul>
                <div className="d-flex gap-2 flex-wrap">
                  <Link to={`/track/${o.id}`} className="btn btn-sm btn-outline-scoop">Track</Link>
                  <button type="button" className="btn btn-sm btn-scoop" onClick={() => reorder(o)}>Reorder</button>
                </div>
              </li>
            )
          })}
        </ul>
      )}
      {shown && orders.length < shown.total && size < 100 && <button type="button" className="btn btn-outline-scoop mt-3" onClick={() => setSize((s) => s + 10)}>Show older orders</button>}
      </>)}
    </Container>
  )
}
