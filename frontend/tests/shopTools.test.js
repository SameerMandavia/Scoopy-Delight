import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { SHOP, applyServerShop, closedNow } from '../src/shared/data/config'
import { FLAVOURS, allFlavours, applyServerCatalog, getFlavour } from '../src/shared/data/flavours'
import { toHindi } from '../src/shared/data/hiText'
import { canReorder, itemDetails, shortLines } from '../src/features/orders/orders'
import { busyDays, busyHours, hourSpan, share } from '../src/features/admin/reports'
import { shopTime, tomorrowAt, whenOpen } from '../src/shared/utils/slots'

const MOCHA = { id: 'cafe-mocha', name: 'Café Mocha', nameHi: 'कैफ़े मोका', category: 'Chocolate', description: 'Coffee and chocolate.', descriptionHi: '', price: 149, defaultPrice: 149, stock: 5, soldOut: false, bestseller: false, rating: 0, reviews: 0, color: '#6b4433', image: '/api/photos/1.jpg', vegan: false, eggless: true, nutFree: false, hidden: false }

describe('the menu from the server', () => {
  it('gets a new flavour, its allergy answers and its Hindi name', () => {
    expect(applyServerCatalog([MOCHA])).toBe(true); expect(applyServerCatalog([MOCHA])).toBe(false)
    expect(FLAVOURS.at(-1)).toMatchObject({ id: 'cafe-mocha', nutFree: false, image: '/api/photos/1.jpg' }); expect(FLAVOURS).toHaveLength(15)
    expect(toHindi('Café Mocha')).toBe('कैफ़े मोका'); expect(toHindi('Coffee and chocolate.')).toBe('Coffee and chocolate.')
  })
  it('follows changed allergy answers of an old flavour', () => {
    const was = getFlavour('mint-chip').nutFree
    applyServerCatalog([{ id: 'mint-chip', nutFree: !was }]); expect(getFlavour('mint-chip').nutFree).toBe(!was); applyServerCatalog([{ id: 'mint-chip', nutFree: was }])
  })
  it('keeps the name of a flavour that is off the menu, but nobody can buy it', () => {
    applyServerCatalog([{ ...MOCHA, hidden: true }])
    expect(FLAVOURS.some((f) => f.id === 'cafe-mocha')).toBe(false); expect(allFlavours()).toHaveLength(15)
    expect(itemDetails({ scoops: ['cafe-mocha'], vessel: 'cup' })).toContain('Café Mocha')
    expect(canReorder({ id: 'cafe-mocha' })).toBe(false); expect(shortLines([{ key: 'a', id: 'cafe-mocha', qty: 1 }]).a.left).toBe(0)
    applyServerCatalog([MOCHA]); expect(canReorder({ id: 'cafe-mocha' })).toBe(true)
  })
  it('ignores rows that are not flavours', () => { applyServerCatalog([{ id: 'x' }, { name: 'y', price: 3 }]); expect(allFlavours()).toHaveLength(15) })
})

describe('a closed shop', () => {
  beforeEach(() => { vi.useFakeTimers({ now: new Date('2026-12-29T15:00:00Z') }) }) // 20:30 in India
  afterEach(() => { vi.useRealTimers(); applyServerShop({ ...structuredClone(SHOP), closed: null }) })
  const close = (closed) => applyServerShop({ ...structuredClone(SHOP), closed })
  it('is closed until its time, and then opens by itself', () => {
    expect(closedNow()).toBe(null); expect(close({ message: 'Hi', until: '2026-12-30T05:30:00Z' })).toBe(true); expect(closedNow().message).toBe('Hi')
    vi.setSystemTime(new Date('2026-12-30T05:30:00Z')); expect(closedNow()).toBe(null)
  })
  it('stays closed without a time', () => { close({ message: '', until: null }); vi.setSystemTime(new Date('2027-12-30T05:30:00Z')); expect(closedNow()).not.toBe(null) })
  it('uses the clock of the shop', () => {
    expect(shopTime('2026-12-30T05:30:00Z')).toBe('2026-12-30T11:00'); expect(shopTime('2026-12-29T18:30:00Z')).toBe('2026-12-30T00:00')
    expect(whenOpen('2026-12-30T05:30:00Z')).toMatch(/Wed.*30 Dec.*11:00/)
    const seen = []; expect(tomorrowAt((d) => { seen.push(d); return { open: '10:15' } })).toBe('2026-12-30T10:15'); expect(seen).toEqual([3]); expect(tomorrowAt(() => null)).toBe('2026-12-30T11:00')
  })
})

describe('reports', () => {
  const busy = [{ day: 1, hour: 19, orders: 3, total: 600 }, { day: 7, hour: 19, orders: 2, total: 400 }, { day: 7, hour: 21, orders: 1, total: 100 }]
  it('adds up hours and days', () => {
    const bars = busyHours(busy); expect(bars).toHaveLength(8); expect(bars.find((b) => b.hour === 19)).toMatchObject({ orders: 5, total: 1000, name: '7 pm – 8 pm' }); expect(bars.at(-1).hour).toBe(23)
    expect(busyDays(busy)[6]).toEqual({ name: 'Sunday', orders: 3, total: 500 })
  })
  it('stays inside the day', () => {
    for (const hour of [0, 3, 23]) { const b = busyHours([{ day: 1, hour, orders: 1, total: 1 }]); expect(b).toHaveLength(8); expect(b[0].hour).toBeGreaterThanOrEqual(0); expect(b.at(-1).hour).toBeLessThanOrEqual(23) }
    expect(busyHours([{ day: 1, hour: 0, orders: 1, total: 1 }, { day: 1, hour: 23, orders: 1, total: 1 }])).toHaveLength(24)
  })
  it('writes hours and shares', () => { expect(hourSpan(11)).toBe('11 am – 12 pm'); expect(hourSpan(23)).toBe('11 pm – 12 am'); expect(share(1, 3)).toBe('33%'); expect(share(0, 0)).toBe('0%') })
})
