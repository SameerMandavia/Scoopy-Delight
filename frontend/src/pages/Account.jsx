import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Container } from 'react-bootstrap'
import { useAuth } from '../context/AuthContext'
import { useCart } from '../context/CartContext'
import { useToast } from '@/shared/context/ToastContext'
import { canReorder, stageAt, STAGES, toOrder } from '../utils/orders'
import useApi from '@/shared/hooks/useApi'
import LoadError from '@/shared/ui/LoadError'
import Addresses from '../components/Addresses'
import Birthday from '../components/Birthday'
import Points from '../components/Points'
import EmptyState from '@/shared/ui/EmptyState'
import { useT } from '@/shared/context/LanguageContext'
import { formatINR } from '@/shared/utils/pricing'
import { slotLabel } from '@/shared/utils/slots'

export default function Account() {
  const { user, isAdmin, logout } = useAuth()
  const { addItem } = useCart()
  const { show } = useToast()
  const navigate = useNavigate()
  const { t, tr, locale } = useT()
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
      if (canReorder(it)) { addItem(it.id, it.size, it.toppings ?? [], it.qty, it.scoops ?? [], it.vessel); added++ }
    })
    show({ message: added ? t('acc.added', added > 1 ? 'Added {n} items from {code} to your cart.' : 'Added {n} item from {code} to your cart.', { n: added, code: o.id }) : t('acc.gone', 'Those items are not available to reorder.'), actions: added ? [{ label: t('cart.view', 'View cart'), onClick: () => navigate('/cart') }] : [] })
  }

  return (
    <Container className="py-4 py-lg-5" style={{ maxWidth: 820 }}>
      <div className="d-flex flex-wrap justify-content-between align-items-start gap-3 mb-4">
        <div>
          <h1 className="display-6 mb-1">{t('acc.hi', 'Hi, {name}!', { name: user.name.split(' ')[0] })}</h1>
          <p className="text-soft mb-0">{user.email}</p>
        </div>
        <div className="d-flex gap-2 flex-wrap">
          {isAdmin && <Link to="/admin" className="btn btn-scoop">Admin dashboard</Link>}
          <button type="button" className="btn btn-outline-scoop" onClick={logout}>{t('auth.logout', 'Log out')}</button>
        </div>
      </div>
      {isAdmin ? (
        <div className="panel">Admin accounts manage the shop and don’t place orders. Use the <Link to="/admin">dashboard</Link> to review orders, update the menu and see customers.</div>
      ) : (<>
      <h2 className="section-title mb-3">{t('acc.orders', 'Your orders')}</h2>
      {error ? <LoadError error={error} onRetry={reload} /> : loading && !shown ? <div className="d-grid gap-3" role="status" aria-label={t('acc.loading', 'Loading your orders')}>{[0, 1].map((i) => <div key={i} className="skeleton" style={{ height: 130 }} />)}</div> : orders.length === 0 ? (
        <EmptyState art="cart" title={t('acc.none', 'No orders yet')} text={t('acc.noneText', 'Your orders will show up here.')} actionLabel={t('hero.menu', 'See the menu')} to="/menu" />
      ) : (
        <ul className="list-unstyled line-list">
          {orders.map((o) => {
            const st = stageAt(o)
            return (
              <li key={o.id}>
                <div className="d-flex flex-wrap justify-content-between gap-2">
                  <strong className="fs-5">{o.items.map((it) => `${it.qty} × ${tr(it.name)}`).join(', ')}</strong>
                  <span className={`status-pill s-${o.status}`}>{st.cancelled ? t('st.cancelled', 'Cancelled') : t(`st.${o.status}`, STAGES[st.idx].label)}</span>
                </div>
                <p className="text-soft mb-2">{formatINR(o.total)}, {new Date(o.placedAt).toLocaleString(locale, { dateStyle: 'medium', timeStyle: 'short' })}<br />{t('track.order', 'Order {code}', { code: o.id })}{o.gift && <><br />{t('gift.for', 'Gift for {name}', { name: o.name })}</>}{o.slotStart && !st.done && <><br />{t('slot.arrives', 'Delivery time:')} {slotLabel(o.slotStart, locale)}</>}</p>
                <div className="d-flex gap-2 flex-wrap">
                  <Link to={`/track/${o.id}`} className={`btn ${st.done ? 'btn-outline-scoop' : 'btn-scoop'}`}>{st.done ? t('acc.view', 'View order') : t('track.button', 'Track order')}</Link>
                  <button type="button" className="btn btn-outline-scoop" onClick={() => reorder(o)}>{t('acc.again', 'Order again')}</button>
                </div>
              </li>
            )
          })}
        </ul>
      )}
      {shown && orders.length < shown.total && size < 100 && <button type="button" className="btn btn-outline-scoop mt-3" onClick={() => setSize((s) => s + 10)}>{t('acc.older', 'Show older orders')}</button>}
      <Points />
      <Birthday />
      <Addresses />
      </>)}
    </Container>
  )
}
