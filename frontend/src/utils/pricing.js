import { getFlavour } from '../data/flavours'
import { SHOP, SIZES, TOPPINGS } from '../data/config'
import { covers } from './coupons'

export const CUSTOM_ID = 'custom-sundae'

/** A sundae's "base price" is the average of its scoops' flavour prices (rounded), so a 1-scoop Small sundae costs the same as that flavour. */
export const sundaeBase = (scoopIds) =>
  Math.round(scoopIds.reduce((s, id) => s + (getFlavour(id)?.price ?? 0), 0) / Math.max(1, scoopIds.length))

export const formatINR = (n) => `₹${Number(n).toLocaleString('en-IN')}`

export const getSize = (id) => SIZES.find((s) => s.id === id) ?? SIZES[0]

/** "Small" in the app's language. */
export const sizeName = (id, t) => t(`size.${getSize(id).id}`, getSize(id).label)

/** Price of ONE unit of a flavour: base + size extra + toppings. */
export const unitPrice = (basePrice, sizeId, toppingIds = []) => {
  const size = getSize(sizeId)
  const toppingTotal = toppingIds.reduce(
    (sum, id) => sum + (TOPPINGS.find((t) => t.id === id)?.price ?? 0),
    0,
  )
  return basePrice + size.extra + toppingTotal
}

/** Same flavour + size + toppings (in any order) + cone or cup => same key; anything else is a separate line. */
export const makeKey = (flavourId, sizeId, toppingIds = [], scoopIds = [], vessel = 'cone') =>
  [flavourId, sizeId, [...toppingIds].sort().join('+'), [...scoopIds].sort().join('+'), ...(vessel === 'cup' ? ['cup'] : [])].join('|')

/** coupon: { code, percent, minOrder, categories, flavours } from the server, or null. `short` = rupees missing to its minimum order; `noMatch` = it is for other flavours than these. */
export const calcTotals = (lines, coupon) => {
  const subtotal = lines.reduce((s, l) => s + l.unit * l.qty, 0)
  const short = coupon ? Math.max(0, coupon.minOrder - subtotal) : 0
  const covered = coupon ? lines.filter((l) => covers(coupon, l)).reduce((s, l) => s + l.unit * l.qty, 0) : 0
  const noMatch = !!coupon && lines.length > 0 && covered === 0
  const discount = coupon && !short ? Math.round((covered * coupon.percent) / 100) : 0
  const afterDiscount = subtotal - discount
  const delivery = subtotal === 0 || afterDiscount > SHOP.prices.freeDeliveryAbove ? 0 : SHOP.prices.deliveryFee
  return { subtotal, discount, afterDiscount, delivery, short, noMatch, total: afterDiscount + delivery }
}

/** Scoop points: at most half the items' price. Only a preview, the server decides. */
export const usablePoints = (balance, totals) => Math.min(balance, Math.floor(totals.afterDiscount / 2))
export const withPoints = (totals, points) => ({ ...totals, pointsUsed: points, total: totals.total - points })
export const pointsEarned = (order) => Math.floor((order.subtotal - order.discount - order.pointsUsed) / 10)
