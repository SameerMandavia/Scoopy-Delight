import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { useAuth } from './AuthContext'
import { useToast } from './ToastContext'
import { guestOrderCodes, statusId, STAGES, toOrder, trackOrder } from '../utils/orders'
import { api } from '../utils/api'

const KEY = 'scoopy-delight:notifs:v1'
const NotificationContext = createContext(null)

const load = () => {
  try { const v = JSON.parse(localStorage.getItem(KEY)); return { list: Array.isArray(v?.list) ? v.list : [], known: v?.known && typeof v.known === 'object' ? v.known : {} } } catch { return { list: [], known: {} } }
}
const MESSAGES = {
  placed: (id) => `Order ${id} placed. We’ve got it!`,
  preparing: (id) => `Order ${id} is being scooped and packed.`,
  out: (id) => `Order ${id} is on its way to you.`,
  delivered: (id) => `Order ${id} was delivered. Enjoy! Tap to rate your scoops.`,
  cancelled: (id) => `Order ${id} was cancelled by the shop.`,
}

const EVERY = 10000

/** Guests have no account, so their recent order numbers are asked one by one. */
const currentOrders = async (user) => {
  if (user) return (await api('/orders/mine?size=10')).items.map(toOrder)
  const results = await Promise.allSettled(guestOrderCodes().slice(0, 3).map(trackOrder))
  return results.filter((r) => r.status === 'fulfilled').map((r) => r.value)
}

/** Watches your orders and turns every status change into a notification (plus a toast). Customers and guests only. */
export function NotificationProvider({ children }) {
  const { user, isAdmin, ready } = useAuth()
  const { show } = useToast()
  const [state, setState] = useState(load)
  const stateRef = useRef(state)
  stateRef.current = state

  useEffect(() => { try { localStorage.setItem(KEY, JSON.stringify(state)) } catch { /* ignore */ } }, [state])

  useEffect(() => {
    if (isAdmin || !ready) return undefined
    let live = true
    const tick = async () => {
      if (document.visibilityState !== 'visible') return
      let orders
      try { orders = await currentOrders(user) } catch { return } // offline: try again next time
      if (!live) return
      const { known } = stateRef.current
      const fresh = []
      const nextKnown = { ...known }
      orders.forEach((o) => {
        const s = statusId(o)
        if (known[o.id] === s) return
        nextKnown[o.id] = s
        // an order we have never seen: only announce it if it is brand new, otherwise just remember it
        if (known[o.id] === undefined && Date.now() - o.placedAt > 5 * 60 * 1000) return
        fresh.push({ id: `${o.id}-${s}`, orderId: o.id, status: s, text: MESSAGES[s](o.id), at: Date.now(), read: false })
      })
      if (!fresh.length && Object.keys(nextKnown).length === Object.keys(known).length) return
      setState((cur) => ({ list: [...fresh.reverse(), ...cur.list].slice(0, 30), known: nextKnown }))
      fresh.forEach((n) => show({ message: n.text }))
    }
    tick()
    const t = setInterval(tick, EVERY)
    window.addEventListener('sd:order', tick)
    return () => { live = false; clearInterval(t); window.removeEventListener('sd:order', tick) }
  }, [user, isAdmin, ready, show])

  const markAllRead = useCallback(() => setState((c) => ({ ...c, list: c.list.map((n) => ({ ...n, read: true })) })), [])
  const clearAll = useCallback(() => setState((c) => ({ ...c, list: [] })), [])
  const value = useMemo(() => ({ list: state.list, unread: state.list.filter((n) => !n.read).length, markAllRead, clearAll }), [state.list, markAllRead, clearAll])
  return <NotificationContext.Provider value={value}>{children}</NotificationContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export const useNotifications = () => {
  const ctx = useContext(NotificationContext)
  if (!ctx) throw new Error('useNotifications must be used inside <NotificationProvider>')
  return ctx
}
// eslint-disable-next-line react-refresh/only-export-components
export const STATUS_EMOJI = Object.fromEntries([...STAGES.map((s) => [s.id, s.emoji]), ['cancelled', '❌']])
