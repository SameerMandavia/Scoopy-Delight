export const SIZES = [
  { id: 'small', label: 'Small', extra: 0, volume: '1 scoop', scoops: 1 },
  { id: 'medium', label: 'Medium', extra: 40, volume: '2 scoops', scoops: 2 },
  { id: 'large', label: 'Large', extra: 80, volume: '3 scoops', scoops: 3 },
]

export const TOPPINGS = [
  { id: 'sprinkles', label: 'Rainbow Sprinkles', price: 20 },
  { id: 'choco-chips', label: 'Choco Chips', price: 20 },
  { id: 'nuts', label: 'Crushed Nuts', price: 20 },
  { id: 'caramel', label: 'Caramel Drizzle', price: 20 },
  { id: 'cream', label: 'Whipped Cream', price: 20 },
  { id: 'cherry', label: 'Cherry on Top', price: 20 },
]

/** What a sundae from the builder is served in; same price. */
export const VESSELS = [
  { id: 'cone', label: 'Waffle cone', emoji: '🍦' },
  { id: 'cup', label: 'Paper cup', emoji: '🍨' },
]

export const MAX_QTY = 10
export const STORAGE_KEY = 'scoopy-delight:cart:v1'

/**
 * What the admin sets in Admin > Shop details. These are only the start values (same as ShopConfig.DEFAULT on the server):
 * the server's are copied onto them, and remembered for the next visit. Do not edit them here to change the shop.
 */
export const SHOP = {
  contact: { address: '', phone: '', email: '', instagram: '', facebook: '', x: '' }, // empty = not shown
  prices: { deliveryFee: 49, freeDeliveryAbove: 499, medium: 40, large: 80, topping: 20 },
  hours: { weekday: { open: '11:00', close: '22:00' }, saturday: { open: '10:00', close: '23:30' }, sunday: { open: '10:00', close: '23:00' } }, // null = closed
  delivery: { pins: [] }, // empty = everywhere
  closed: null, // or { message, until }: see closedNow()
}
const SHOP_KEY = 'scoopy-delight:shop:v1'
const parts = ({ contact, prices, hours, delivery, closed }) => ({ contact, prices, hours, delivery: delivery ?? { pins: [] }, closed: closed ?? null }) // older saved copies have no delivery area

/** Updates SHOP, SIZES and TOPPINGS in place; returns true when something actually changed. */
export function applyServerShop(next) {
  if (!next?.contact || !next.prices || !next.hours) return false
  if (JSON.stringify(parts(next)) === JSON.stringify(parts(SHOP))) return false
  Object.assign(SHOP, parts(next))
  SIZES.forEach((s) => { s.extra = SHOP.prices[s.id] ?? 0 }) // small has no extra
  TOPPINGS.forEach((x) => { x.price = SHOP.prices.topping })
  try { localStorage.setItem(SHOP_KEY, JSON.stringify(SHOP)) } catch { /* ignore */ }
  return true
}
try { applyServerShop(JSON.parse(localStorage.getItem(SHOP_KEY))) } catch { /* bad cache: use the start values */ }

/** False for a complete PIN code outside the delivery area. Only a quick answer: the server checks it again. */
export const deliversTo = (pin) => !SHOP.delivery.pins.length || !/^[1-9]\d{5}$/.test(pin) || SHOP.delivery.pins.includes(pin)

/** The admin closed the shop: { message, until }, where until is null when nobody knows yet. Otherwise null; the normal opening hours are not looked at. */
export const closedNow = () => (SHOP.closed && (!SHOP.closed.until || Date.parse(SHOP.closed.until) > Date.now()) ? SHOP.closed : null)

/** '22:00' -> '10:00 PM' */
const clock = (time) => { const [h, m] = time.split(':'); return `${h % 12 || 12}:${m} ${h < 12 ? 'AM' : 'PM'}` }
const hoursText = (day) => (day ? `${clock(day.open)} – ${clock(day.close)}` : 'Closed')
/** [['Monday – Friday', '11:00 AM – 10:00 PM'], ...] */
export const openingHours = () => [['Monday – Friday', SHOP.hours.weekday], ['Saturday', SHOP.hours.saturday], ['Sunday', SHOP.hours.sunday]].map(([name, day]) => [name, hoursText(day)])
