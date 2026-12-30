// Orders live on the server. This file maps them for the screens and remembers, on this device,
// the order numbers placed here (so guests can find them again) and which flavours were reviewed.
import { api } from '@/shared/utils/api'
import { TOPPINGS, VESSELS } from '@/shared/data/config'
import { getFlavour } from '@/shared/data/flavours'
import { CUSTOM_ID } from '@/shared/utils/pricing'

export const STAGES = [
  { id: 'placed', label: 'Order placed', text: 'We have your order.', emoji: '🧾' },
  { id: 'preparing', label: 'Scooping', text: 'Our team is scooping and packing your order.', emoji: '🍨' },
  { id: 'ready', label: 'Ready', text: 'Packed and waiting for the rider.', emoji: '🛍️' },
  { id: 'out', label: 'On the way', text: 'Your rider is heading to you.', emoji: '🛵' },
  { id: 'delivered', label: 'Delivered', text: 'Enjoy your scoops!', emoji: '🎉' },
]

/** "29 Dec, 8:46 pm", for lists on the staff pages. */
export const shortTime = (at) => new Date(at).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', ...(new Date(at).getFullYear() !== new Date().getFullYear() && { year: 'numeric' }) })

/** Every status an order can have, for the staff pages. */
export const STATUS = [...STAGES.map(({ id, label }) => ({ id, label })), { id: 'cancelled', label: 'Cancelled' }]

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
  gift: o.gift ?? null, // { from, phone, message }; phone and message only for the sender and the shop
  cancelledByCustomer: !!o.cancelledByCustomer, // false = the shop did it
  sample: !!o.sample,
  userId: o.userId ?? null,
  items: o.items,
})

/** Effective status id of an order: placed | preparing | ready | out | delivered | cancelled. */
export const statusId = (order) => order.status

/** Where the order is on the road: stage index and 0..1 progress. */
export const stageAt = (order) => {
  if (order.status === 'cancelled') return { idx: 0, progress: 0, done: true, cancelled: true }
  const idx = Math.max(0, STAGES.findIndex((s) => s.id === order.status))
  return { idx, progress: idx / (STAGES.length - 1), done: idx === STAGES.length - 1, cancelled: false }
}

const english = (text) => text
/** What is in one item: "Paper cup · Vanilla Bean + Mint Chip · Crushed Nuts". Empty for a plain flavour. `tr` translates. */
export const itemDetails = (it, tr = english) => [
  it.scoops?.length ? tr(VESSELS.find((v) => v.id === it.vessel)?.label ?? VESSELS[0].label) : '',
  (it.scoops ?? []).map((id) => tr(getFlavour(id)?.name ?? id)).join(' + '),
  (it.toppings ?? []).map((id) => tr(TOPPINGS.find((x) => x.id === id)?.label ?? id)).join(', '),
].filter(Boolean).join(' · ')

/** Can this item of an old order be bought again? A sundae needs every one of its flavours. */
export const canReorder = (it) => {
  const ids = it.id === CUSTOM_ID ? it.scoops ?? [] : [it.id]
  return ids.length > 0 && ids.every((id) => { const f = getFlavour(id); return !!f && !f.soldOut })
}

/**
 * Cart lines the shop cannot make right now: line key -> { id, left, need } of the first flavour that is short.
 * Counted like the server does (order/OrderService.java): every scoop of a sundae takes one, for all lines together.
 */
export const shortLines = (lines) => {
  const idsOf = (l) => (l.scoops?.length ? l.scoops : [l.id])
  const need = {}
  lines.forEach((l) => idsOf(l).forEach((id) => { need[id] = (need[id] ?? 0) + l.qty }))
  const left = (id) => { const f = getFlavour(id); return !f || f.soldOut ? 0 : f.stock ?? Infinity }
  const result = {}
  lines.forEach((l) => {
    const id = idsOf(l).filter((x) => left(x) < need[x]).sort((a, b) => left(a) - left(b))[0]
    if (id) result[l.key] = { id, left: left(id), need: need[id] }
  })
  return result
}

/** Opens the builder with this sundae filled in, for example for a friend. */
export const sundaeLink = (l, more = {}) => `/build?${new URLSearchParams({ scoops: l.scoops.join(','), size: l.size, vessel: l.vessel, toppings: l.toppings.join(','), ...more })}`
/** The same from the cart: adding it there replaces the old one. */
export const changeLink = (l) => sundaeLink(l, { qty: l.qty, change: l.key })

const read = (key, empty) => { try { return JSON.parse(localStorage.getItem(key)) ?? empty } catch { return empty } }
const write = (key, value) => { try { localStorage.setItem(key, JSON.stringify(value)) } catch { /* storage blocked */ } }

const GUEST = 'scoopy-delight:guest-orders:v1'
export const guestOrderCodes = () => { const v = read(GUEST, []); return Array.isArray(v) ? v : [] }
const KEYS = 'scoopy-delight:guest-keys:v1' // order number -> the key it was made with: proof that this browser ordered it
const guestKeys = () => { const v = read(KEYS, {}); return v && typeof v === 'object' ? v : {} }
export const guestKey = (code) => (Object.hasOwn(guestKeys(), code) ? guestKeys()[code] : null)
export const rememberGuestOrder = (code, key) => {
  const codes = [code, ...guestOrderCodes().filter((c) => c !== code)].slice(0, 10)
  const keys = { ...guestKeys(), [code]: key }
  write(GUEST, codes)
  write(KEYS, Object.fromEntries(codes.filter((c) => keys[c]).map((c) => [c, keys[c]])))
}

const RATED = 'scoopy-delight:rated:v1'
export const ratedFlavours = (code) => read(RATED, {})[code] ?? {}
export const saveRated = (code, rated) => write(RATED, { ...read(RATED, {}), [code]: rated })

export const placeOrder = async (body, idempotencyKey) =>
  toOrder(await api('/orders', { method: 'POST', body, headers: { 'Idempotency-Key': idempotencyKey } }))

export const cancelOrder = async (code) => toOrder(await api(`/orders/${encodeURIComponent(code)}/cancel`, { method: 'POST', body: { key: guestKey(code) } }))

export const trackOrder = async (code) => toOrder(await api(`/orders/${encodeURIComponent(code)}`))
