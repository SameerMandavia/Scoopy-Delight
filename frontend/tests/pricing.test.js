import { describe, expect, it } from 'vitest'
import { sundaeImage } from '../src/features/sundae/sundaeImage'
import { itemDetails } from '../src/features/orders/orders'
import { calcTotals, formatINR, getSize, makeKey, pointsEarned, sundaeBase, unitPrice, usablePoints, withPoints } from '../src/shared/utils/pricing'
import { couponFor } from '../src/shared/utils/coupons'
import { SHOP, applyServerShop, deliversTo, openingHours } from '../src/shared/data/config'

const { deliveryFee: DELIVERY_FEE, freeDeliveryAbove: FREE_DELIVERY_ABOVE } = SHOP.prices

describe('unitPrice', () => {
  it('Small is the base price', () => expect(unitPrice(100, 'small')).toBe(100))
  it('Medium adds 40 and Large adds 80', () => {
    expect(unitPrice(100, 'medium')).toBe(140)
    expect(unitPrice(100, 'large')).toBe(180)
  })
  it('each topping adds 20', () => expect(unitPrice(100, 'large', ['nuts', 'cream'])).toBe(220))
  it('ignores unknown toppings and falls back to Small for unknown sizes', () => {
    expect(unitPrice(100, 'small', ['nope'])).toBe(100)
    expect(unitPrice(100, 'giant')).toBe(100)
    expect(getSize('giant').id).toBe('small')
  })
})

describe('makeKey (same flavour + size + toppings = one cart line)', () => {
  it('ignores topping order', () => expect(makeKey('mango', 'small', ['nuts', 'cream'])).toBe(makeKey('mango', 'small', ['cream', 'nuts'])))
  it('different size is a different line', () => expect(makeKey('mango', 'small')).not.toBe(makeKey('mango', 'medium')))
  it('different toppings is a different line', () => expect(makeKey('mango', 'small', ['nuts'])).not.toBe(makeKey('mango', 'small')))
})

describe('sundaeBase', () => {
  it('is the rounded average of the scoop prices', () => {
    expect(sundaeBase(['vanilla-bean'])).toBe(99)
    expect(sundaeBase(['vanilla-bean', 'strawberry-swirl'])).toBe(Math.round((99 + 109) / 2))
  })
  it('does not divide by zero', () => expect(sundaeBase([])).toBe(0))
})

describe('calcTotals: delivery and coupons', () => {
  const lines = (n) => [{ unit: n, qty: 1 }]
  const SCOOP10 = { code: 'SCOOP10', percent: 10, minOrder: 0 }
  it('charges delivery below the free-delivery limit', () => {
    const t = calcTotals(lines(400))
    expect(t).toMatchObject({ subtotal: 400, discount: 0, delivery: DELIVERY_FEE, total: 449 })
  })
  it('free delivery needs MORE than 499 after discount (499 still pays)', () => {
    expect(calcTotals(lines(FREE_DELIVERY_ABOVE)).delivery).toBe(DELIVERY_FEE)
    expect(calcTotals(lines(FREE_DELIVERY_ABOVE + 1)).delivery).toBe(0)
  })
  it('SCOOP10 takes 10% off the items', () => {
    const t = calcTotals(lines(400), SCOOP10)
    expect(t).toMatchObject({ discount: 40, afterDiscount: 360, delivery: DELIVERY_FEE, total: 409 })
  })
  it('free delivery is judged after the discount', () => {
    expect(calcTotals(lines(555), SCOOP10)).toMatchObject({ discount: 56, afterDiscount: 499, delivery: DELIVERY_FEE })
    expect(calcTotals(lines(556), SCOOP10)).toMatchObject({ discount: 56, afterDiscount: 500, delivery: 0, total: 500 })
  })
  it('a coupon waits until the minimum order is reached', () => {
    const c = { code: 'BIG', percent: 20, minOrder: 300 }
    expect(calcTotals(lines(250), c)).toMatchObject({ discount: 0, short: 50, total: 299 })
    expect(calcTotals(lines(300), c)).toMatchObject({ discount: 60, short: 0 })
  })
  describe('a coupon for chosen flavours', () => {
    const cart = [{ id: 'rose-kulfi', unit: 129, qty: 1 }, { id: 'vanilla-bean', unit: 99, qty: 2 }]
    const sundae = (...scoops) => [{ id: 'custom-sundae', scoops, unit: 174, qty: 1 }]
    const kulfi = { code: 'K', percent: 10, minOrder: 0, categories: ['Kulfi'], flavours: [] }
    it('takes the discount only from those items', () => expect(calcTotals(cart, kulfi)).toMatchObject({ subtotal: 327, discount: 13, noMatch: false }))
    it('can name single flavours', () => expect(calcTotals(cart, { ...kulfi, categories: [], flavours: ['vanilla-bean'] }).discount).toBe(20))
    it('counts a sundae only when all its scoops fit', () => {
      expect(calcTotals(sundae('rose-kulfi', 'kesar-pista-kulfi'), kulfi).discount).toBe(17)
      expect(calcTotals(sundae('rose-kulfi', 'vanilla-bean'), kulfi)).toMatchObject({ discount: 0, noMatch: true })
    })
    it('the minimum order counts all items', () => expect(calcTotals(cart, { ...kulfi, minOrder: 300 })).toMatchObject({ short: 0, discount: 13 }))
    it('a coupon saved by an older version still works for everything', () => expect(calcTotals(cart, SCOOP10).discount).toBe(33))
    it('names what it is for', () => { expect(couponFor(kulfi)).toBe('Kulfi'); expect(couponFor({ ...kulfi, categories: [], flavours: ['rose-kulfi', 'mint-chip'] })).toBe('Rose Kulfi, Mint Chip'); expect(couponFor(SCOOP10)).toBe('') })
  })
  it('an empty cart is free', () => expect(calcTotals([], SCOOP10)).toMatchObject({ subtotal: 0, delivery: 0, total: 0 }))
  it('multiplies by quantity', () => expect(calcTotals([{ unit: 120, qty: 3 }, { unit: 99, qty: 2 }]).subtotal).toBe(558))
})

describe('delivery area', () => {
  const save = (delivery) => applyServerShop({ contact: SHOP.contact, prices: SHOP.prices, hours: SHOP.hours, delivery })
  it('is everywhere until the admin enters PIN codes', () => {
    expect(deliversTo('110001')).toBe(true)
    save({ pins: ['560038'] })
    expect([deliversTo('560038'), deliversTo('110001'), deliversTo('1100')]).toEqual([true, false, true]) // half typed: not wrong yet
    save(undefined) // a copy saved by an older version
    expect(deliversTo('110001')).toBe(true)
  })
})

describe('formatINR', () => {
  it('uses the rupee sign and Indian digit grouping', () => {
    expect(formatINR(99)).toBe('₹99')
    expect(formatINR(1234567)).toBe('₹12,34,567')
  })
})

describe('scoop points', () => {
  const totals = { subtotal: 109, discount: 0, afterDiscount: 109, delivery: 49, total: 158 }
  it('uses at most half the items price and keeps the delivery fee', () => {
    expect(usablePoints(100, totals)).toBe(54)
    expect(usablePoints(20, totals)).toBe(20)
    expect(withPoints(totals, 54)).toMatchObject({ pointsUsed: 54, delivery: 49, total: 104 })
    expect(pointsEarned({ subtotal: 327, discount: 33, pointsUsed: 0 })).toBe(29)
  })
})

describe('cone or cup', () => {
  it('is a line of its own in the cart, and old carts keep their key', () => {
    const key = (v) => makeKey('custom-sundae', 'small', [], ['mint-chip'], v)
    expect(key('cone')).toBe(key(undefined)); expect(key('cup')).not.toBe(key('cone'))
  })
  it('is written with what is inside', () => {
    expect(itemDetails({ vessel: 'cup', scoops: ['mint-chip', 'vanilla-bean'], toppings: ['nuts'] })).toBe('Paper cup · Mint Chip + Vanilla Bean · Crushed Nuts')
    expect(itemDetails({ scoops: ['mint-chip'], toppings: [] })).toBe('Waffle cone · Mint Chip') // an old order
    expect(itemDetails({ vessel: 'cone', scoops: [], toppings: ['cherry'] })).toBe('Cherry on Top'); expect(itemDetails({ toppings: [] })).toBe('')
  })
})

describe('cart picture of a sundae', () => {
  const svg = (x) => decodeURIComponent(sundaeImage(x).replace('data:image/svg+xml,', ''))
  it('shows cone or cup, every scoop and the toppings', () => {
    const cone = svg({ scoops: ['mint-chip', 'mango-sorbet'] }), cup = svg({ scoops: ['mint-chip'], vessel: 'cup', toppings: ['cherry'] })
    expect(cone).toContain('#7fdcb5'); expect(cone).toContain('#ffc83d'); expect(cone).toContain('#e4a95a')
    expect(cup).not.toContain('#e4a95a'); expect(cup).toContain('#cc3266'); expect(cup).toContain('#e53950')
  })
})

describe('shop details from the server', () => {
  const start = structuredClone(SHOP)
  afterEach(() => { applyServerShop(structuredClone(start)) })
  it('change every price, and say so once', () => {
    const next = { ...structuredClone(start), prices: { deliveryFee: 30, freeDeliveryAbove: 200, medium: 50, large: 90, topping: 25 } }
    expect(applyServerShop(next)).toBe(true); expect(applyServerShop(structuredClone(next))).toBe(false)
    expect(unitPrice(100, 'small')).toBe(100); expect(unitPrice(100, 'medium', ['nuts'])).toBe(175); expect(unitPrice(100, 'large')).toBe(190)
    expect(calcTotals([{ unit: 200, qty: 1 }]).total).toBe(230); expect(calcTotals([{ unit: 201, qty: 1 }]).total).toBe(201)
    expect(JSON.parse(localStorage.getItem('scoopy-delight:shop:v1')).prices.topping).toBe(25)
  })
  it('show the opening hours the way people write them', () => {
    expect(openingHours().map((x) => x[1])).toEqual(['11:00 AM – 10:00 PM', '10:00 AM – 11:30 PM', '10:00 AM – 11:00 PM'])
    applyServerShop({ ...structuredClone(start), hours: { weekday: { open: '00:30', close: '12:05' }, saturday: null, sunday: start.hours.sunday } })
    expect(openingHours().slice(0, 2).map((x) => x[1])).toEqual(['12:30 AM – 12:05 PM', 'Closed'])
  })
  it('ignore an answer that is not a shop', () => { for (const x of [null, {}, { prices: {} }]) expect(applyServerShop(x)).toBe(false); expect(SHOP).toEqual(start) })
})
