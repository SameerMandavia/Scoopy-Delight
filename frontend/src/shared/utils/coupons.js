import { getFlavour } from '../data/flavours'

/** What a coupon is for, like "Kulfi, Nutty" or "Rose Kulfi". Empty = everything. `t` and `tr` translate; the staff pages leave them out. */
export const couponFor = (coupon, t = (key, text) => text, tr = (text) => text) => [
  ...(coupon?.categories ?? []).map((c) => t(`cat.${c}`, c)),
  ...(coupon?.flavours ?? []).map((id) => tr(getFlavour(id)?.name ?? id)),
].join(', ')

/** Does the coupon work for this cart line? A custom sundae counts only when all its scoops do. Same as Coupon.covers() on the server. */
export const covers = (coupon, line) => {
  const categories = coupon.categories ?? [], flavours = coupon.flavours ?? [] // coupons kept by older versions have none
  if (!categories.length && !flavours.length) return true
  return (line.scoops?.length ? line.scoops : [line.id]).every((id) => flavours.includes(id) || categories.includes(getFlavour(id)?.category))
}
