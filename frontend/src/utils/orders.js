// Orders live on the server. This file maps them for the screens and remembers, on this device,
// the order numbers placed here (so guests can find them again) and which flavours were reviewed.
import { api } from './api'

export const STAGES = [
  { id: 'placed', label: 'Order placed', text: 'We have your order.', emoji: '🧾' },
  { id: 'preparing', label: 'Scooping', text: 'Our team is scooping and packing your order.', emoji: '🍨' },
  { id: 'out', label: 'On the way', text: 'Your rider is heading to you.', emoji: '🛵' },
  { id: 'delivered', label: 'Delivered', text: 'Enjoy your scoops!', emoji: '🎉' },
]

/** Server order -> the shape the screens use. */
export const toOrder = (o) => ({
  id: o.code,
  status: o.status.toLowerCase(),
  placedAt: Date.parse(o.placedAt),
  name: o.customerName,
  phone: o.phone ?? null,
  address: o.address ?? null,
  pin: o.pin,
  subtotal: o.subtotal,
  discount: o.discount,
  pointsUsed: o.pointsUsed ?? 0,
  delivery: o.delivery,
  total: o.total,
  coupon: o.coupon ?? null,
  slotStart: o.slotStart ?? null, // null = deliver now
  sample: !!o.sample,
  userId: o.userId ?? null,
  items: o.items,
})

/** Effective status id of an order: placed | preparing | out | delivered | cancelled. */
export const statusId = (order) => order.status

/** Where the order is on the road: stage index and 0..1 progress. */
export const stageAt = (order) => {
  if (order.status === 'cancelled') return { idx: 0, progress: 0, done: true, cancelled: true }
  const idx = Math.max(0, STAGES.findIndex((s) => s.id === order.status))
  return { idx, progress: idx / (STAGES.length - 1), done: idx === STAGES.length - 1, cancelled: false }
}

const read = (key, empty) => { try { return JSON.parse(localStorage.getItem(key)) ?? empty } catch { return empty } }
const write = (key, value) => { try { localStorage.setItem(key, JSON.stringify(value)) } catch { /* storage blocked */ } }

const GUEST = 'scoopy-delight:guest-orders:v1'
export const guestOrderCodes = () => { const v = read(GUEST, []); return Array.isArray(v) ? v : [] }
export const rememberGuestOrder = (code) => write(GUEST, [code, ...guestOrderCodes().filter((c) => c !== code)].slice(0, 10))

const RATED = 'scoopy-delight:rated:v1'
export const ratedFlavours = (code) => read(RATED, {})[code] ?? {}
export const saveRated = (code, rated) => write(RATED, { ...read(RATED, {}), [code]: rated })

export const placeOrder = async (body, idempotencyKey) =>
  toOrder(await api('/orders', { method: 'POST', body, headers: { 'Idempotency-Key': idempotencyKey } }))

export const trackOrder = async (code) => toOrder(await api(`/orders/${encodeURIComponent(code)}`))
