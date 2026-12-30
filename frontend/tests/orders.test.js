import { describe, expect, it } from 'vitest'
import { getFlavour } from '../src/shared/data/flavours'
import { STAGES, canReorder, changeLink, guestOrderCodes, ratedFlavours, rememberGuestOrder, saveRated, shortLines, stageAt, statusId, toOrder } from '../src/features/orders/orders'

const server = (extra = {}) => ({ code: 'SDABC23456', status: 'PLACED', placedAt: '2026-01-02T03:04:05Z', customerName: 'Asha', pin: '560001', subtotal: 100, discount: 0, delivery: 49, total: 149, items: [], ...extra })

describe('server order to screen order', () => {
  it('maps the names, lower-cases the status and reads the time', () => {
    const o = toOrder(server({ status: 'OUT' }))
    expect(o).toMatchObject({ id: 'SDABC23456', status: 'out', name: 'Asha', address: null, phone: null })
    expect(o.placedAt).toBe(Date.UTC(2026, 0, 2, 3, 4, 5))
  })
})

describe('delivery progress', () => {
  it.each([['placed', 0, 0], ['preparing', 1, 1 / 4], ['ready', 2, 2 / 4], ['out', 3, 3 / 4], ['delivered', 4, 1]])('%s is stage %i', (status, idx, progress) => {
    expect(stageAt({ status })).toMatchObject({ idx, progress, done: idx === 4, cancelled: false })
  })
  it('cancelled orders are finished and flagged', () => {
    expect(stageAt({ status: 'cancelled' })).toMatchObject({ cancelled: true, done: true })
    expect(statusId({ status: 'cancelled' })).toBe('cancelled')
  })
  it('has the five stages in order', () => expect(STAGES.map((s) => s.id)).toEqual(['placed', 'preparing', 'ready', 'out', 'delivered']))
})

describe('remembered on this device', () => {
  it('keeps the newest guest orders first, without duplicates', () => {
    rememberGuestOrder('A'); rememberGuestOrder('B'); rememberGuestOrder('A')
    expect(guestOrderCodes()).toEqual(['A', 'B'])
  })
  it('keeps reviewed flavours per order', () => {
    saveRated('A', { mango: true })
    expect(ratedFlavours('A')).toEqual({ mango: true })
    expect(ratedFlavours('B')).toEqual({})
  })
})

describe('order again', () => {
  const sundae = (...scoops) => ({ id: 'custom-sundae', scoops })
  it('a sundae needs all of its flavours', () => {
    expect(canReorder(sundae('mint-chip', 'vanilla-bean'))).toBe(true); expect(canReorder(sundae('mint-chip', 'gone'))).toBe(false); expect(canReorder(sundae())).toBe(false)
    const mint = getFlavour('mint-chip'); mint.soldOut = true
    try { expect(canReorder(sundae('mint-chip', 'vanilla-bean'))).toBe(false); expect(canReorder({ id: 'mint-chip' })).toBe(false) } finally { mint.soldOut = false }
  })
  it('a plain flavour must still be on the menu', () => { expect(canReorder({ id: 'mint-chip', scoops: [] })).toBe(true); expect(canReorder({ id: 'gone' })).toBe(false) })
})

describe('cart lines the shop cannot make now', () => {
  const plain = (id, qty) => ({ key: id, id, qty }), sundae = (key, qty, ...scoops) => ({ key, id: 'custom-sundae', qty, scoops })
  const withStock = (id, change, check) => { const f = getFlavour(id), old = { stock: f.stock, soldOut: f.soldOut }; Object.assign(f, change); try { check() } finally { Object.assign(f, old) } }
  it('says nothing when there is enough, or when the stock is not known', () => {
    withStock('mint-chip', { stock: 3, soldOut: false }, () => expect(shortLines([plain('mint-chip', 3)])).toEqual({}))
    withStock('mint-chip', { stock: undefined, soldOut: false }, () => expect(shortLines([plain('mint-chip', 9)])).toEqual({}))
  })
  it('finds a sold-out flavour, also inside a sundae', () => withStock('mint-chip', { stock: 5, soldOut: true }, () =>
    expect(shortLines([plain('rose-kulfi', 1), sundae('s', 1, 'rose-kulfi', 'mint-chip')])).toEqual({ s: { id: 'mint-chip', left: 0, need: 1 } })))
  it('counts every scoop of every line together, like the server', () => withStock('mint-chip', { stock: 4, soldOut: false }, () =>
    expect(shortLines([plain('mint-chip', 1), sundae('s', 2, 'mint-chip', 'mint-chip')])).toEqual({ 'mint-chip': { id: 'mint-chip', left: 4, need: 5 }, s: { id: 'mint-chip', left: 4, need: 5 } })))
  it('the link to change a sundae carries all of it', () => {
    const q = new URL(changeLink({ key: 'k|1', scoops: ['a', 'b'], size: 'medium', vessel: 'cup', toppings: ['nuts'], qty: 2 }), 'http://x').searchParams
    expect(Object.fromEntries(q)).toEqual({ scoops: 'a,b', size: 'medium', vessel: 'cup', toppings: 'nuts', qty: '2', change: 'k|1' })
  })
})
