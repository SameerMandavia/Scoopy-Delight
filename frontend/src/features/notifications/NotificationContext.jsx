import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { useAuth } from '@/features/auth/AuthContext'
import { useT } from '@/shared/context/LanguageContext'
import { useToast } from '@/shared/context/ToastContext'
import { guestOrderCodes, statusId, STAGES, trackOrder } from '@/features/orders/orders'
import { api } from '@/shared/utils/api'

const KEY = 'scoopy-delight:notifs:v1'
const NotificationContext = createContext(null)

const load = () => {
  try { const v = JSON.parse(localStorage.getItem(KEY)); return { list: Array.isArray(v?.list) ? v.list : [], known: v?.known && typeof v.known === 'object' ? v.known : {} } } catch { return { list: [], known: {} } }
}
const TOASTED = 'scoopy-delight:toasted' // this tab only, so a page reload doesn't repeat old messages
const loadToasted = () => { try { return new Set(JSON.parse(sessionStorage.getItem(TOASTED)) || []) } catch { return new Set() } }
const MESSAGES = {
  placed: 'Order {code} placed. We’ve got it!',
  preparing: 'Order {code} is being scooped and packed.',
  ready: 'Order {code} is ready and waiting for the rider.',
  out: 'Order {code} is on its way to you.',
  delivered: 'Order {code} was delivered. Enjoy! Tap to rate your scoops.',
  cancelled: 'Order {code} was cancelled by the shop.',
}
/** Written when it is shown, so it follows the app's language. */
// eslint-disable-next-line react-refresh/only-export-components
export const notifText = (n, t) => t(`notif.${n.status}`, MESSAGES[n.status], { code: n.orderId })

const EVERY = 10000

/** Guests have no account, so their recent order numbers are asked one by one. */
const currentOrders = async () => {
  const results = await Promise.allSettled(guestOrderCodes().slice(0, 3).map(trackOrder))
  return results.filter((r) => r.status === 'fulfilled').map((r) => r.value)
}

/** Watches your orders and turns every status change into a notification (plus a toast). Customers and guests only. */
export function NotificationProvider({ children }) {
  const { user, isAdmin, isKitchen, ready } = useAuth()
  const { show } = useToast()
  const { t } = useT()
  const say = useRef(t) // a ref, so changing the language does not restart the polling
  say.current = t
  const [state, setState] = useState(load)
  const [remote, setRemote] = useState([]) // signed-in users: kept on the server
  const [toasted] = useState(loadToasted)
  const stateRef = useRef(state)
  stateRef.current = state

  useEffect(() => { try { localStorage.setItem(KEY, JSON.stringify(state)) } catch { /* ignore */ } }, [state])

  useEffect(() => {
    setRemote([])
    if (isAdmin || isKitchen || !ready) return undefined
    let live = true
    const tick = async () => {
      if (document.visibilityState !== 'visible') return
      if (user) {
        let items
        try { items = await api('/me/notifications') } catch { return }
        if (!live) return
        const list = items.map((n) => ({ ...n, at: Date.parse(n.at) }))
        setRemote(list)
        const fresh = list.filter((n) => !n.read && !toasted.has(n.id))
        fresh.forEach((n) => toasted.add(n.id))
        try { sessionStorage.setItem(TOASTED, JSON.stringify([...toasted].slice(-60))) } catch { /* ignore */ }
        // newest first: only the latest step of each order is worth a toast
        fresh.filter((n, i) => fresh.findIndex((x) => x.orderId === n.orderId) === i && Date.now() - n.at < 5 * 60 * 1000)
          .reverse().forEach((n) => show({ message: notifText(n, say.current) }))
        return
      }
      let orders
      try { orders = await currentOrders() } catch { return } // offline: try again next time
      if (!live) return
      const { known } = stateRef.current
      const fresh = []
      const nextKnown = { ...known }
      orders.forEach((o) => {
        const s = statusId(o)
        if (known[o.id] === s) return
        nextKnown[o.id] = s
        if (o.cancelledByCustomer) return // they did it themselves
        // an order we have never seen: only announce it if it is brand new, otherwise just remember it
        if (known[o.id] === undefined && Date.now() - o.placedAt > 5 * 60 * 1000) return
        fresh.push({ id: `${o.id}-${s}`, orderId: o.id, status: s, at: Date.now(), read: false })
      })
      if (!fresh.length && Object.keys(nextKnown).length === Object.keys(known).length) return
      setState((cur) => ({ list: [...fresh.reverse(), ...cur.list].slice(0, 30), known: nextKnown }))
      fresh.forEach((n) => show({ message: notifText(n, say.current) }))
    }
    tick()
    const t = setInterval(tick, EVERY)
    window.addEventListener('sd:order', tick)
    return () => { live = false; clearInterval(t); window.removeEventListener('sd:order', tick) }
  }, [user, isAdmin, isKitchen, ready, show, toasted])

  const markAllRead = useCallback(() => {
    if (!user) return setState((c) => ({ ...c, list: c.list.map((n) => ({ ...n, read: true })) }))
    setRemote((l) => l.map((n) => ({ ...n, read: true })))
    api('/me/notifications/read', { method: 'POST' }).catch(() => { /* the next poll shows the truth */ })
  }, [user])
  const clearAll = useCallback(() => {
    if (!user) return setState((c) => ({ ...c, list: [] }))
    setRemote([])
    api('/me/notifications', { method: 'DELETE' }).catch(() => { /* the next poll shows the truth */ })
  }, [user])
  const list = user ? remote : state.list
  const value = useMemo(() => ({ list, unread: list.filter((n) => !n.read).length, markAllRead, clearAll }), [list, markAllRead, clearAll])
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
