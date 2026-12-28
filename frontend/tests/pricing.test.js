import { describe, expect, it } from 'vitest'
import { calcTotals, formatINR, getSize, makeKey, pointsEarned, sundaeBase, unitPrice, usablePoints, withPoints } from '../src/utils/pricing'
import { COUPONS, DELIVERY_FEE, FREE_DELIVERY_ABOVE } from '../src/data/config'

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
  it('charges delivery below the free-delivery limit', () => {
    const t = calcTotals(lines(400))
    expect(t).toMatchObject({ subtotal: 400, discount: 0, delivery: DELIVERY_FEE, total: 449 })
  })
  it('free delivery needs MORE than 499 after discount (499 still pays)', () => {
    expect(calcTotals(lines(FREE_DELIVERY_ABOVE)).delivery).toBe(DELIVERY_FEE)
    expect(calcTotals(lines(FREE_DELIVERY_ABOVE + 1)).delivery).toBe(0)
  })
  it('SCOOP10 takes 10% off the items', () => {
    const t = calcTotals(lines(400), 'SCOOP10')
    expect(t).toMatchObject({ discount: 40, afterDiscount: 360, delivery: DELIVERY_FEE, total: 409 })
  })
  it('free delivery is judged after the discount', () => {
    expect(calcTotals(lines(555), 'SCOOP10')).toMatchObject({ discount: 56, afterDiscount: 499, delivery: DELIVERY_FEE })
    expect(calcTotals(lines(556), 'SCOOP10')).toMatchObject({ discount: 56, afterDiscount: 500, delivery: 0, total: 500 })
  })
  it('an unknown coupon changes nothing', () => expect(calcTotals(lines(400), 'NOPE').discount).toBe(0))
  it('an empty cart is free', () => expect(calcTotals([], 'SCOOP10')).toMatchObject({ subtotal: 0, delivery: 0, total: 0 }))
  it('multiplies by quantity', () => expect(calcTotals([{ unit: 120, qty: 3 }, { unit: 99, qty: 2 }]).subtotal).toBe(558))
})

describe('coupons', () => {
  it('SCOOP10, RAIN10 and XMAS10 are each 10%', () => {
    for (const code of ['SCOOP10', 'RAIN10', 'XMAS10']) expect(COUPONS[code].percent).toBe(10)
  })
  it('codes are upper case keys', () => expect(Object.keys(COUPONS).every((k) => k === k.toUpperCase())).toBe(true))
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
