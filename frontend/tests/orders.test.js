import { describe, expect, it } from 'vitest'
import { getFlavour } from '../src/data/flavours'
import { STAGES, canReorder, guestOrderCodes, ratedFlavours, rememberGuestOrder, saveRated, stageAt, statusId, toOrder } from '../src/utils/orders'

const server = (extra = {}) => ({ code: 'SDABC23456', status: 'PLACED', placedAt: '2026-01-02T03:04:05Z', customerName: 'Asha', pin: '560001', subtotal: 100, discount: 0, delivery: 49, total: 149, items: [], ...extra })

describe('server order to screen order', () => {
  it('maps the names, lower-cases the status and reads the time', () => {
    const o = toOrder(server({ status: 'OUT' }))
    expect(o).toMatchObject({ id: 'SDABC23456', status: 'out', name: 'Asha', address: null, phone: null })
    expect(o.placedAt).toBe(Date.UTC(2026, 0, 2, 3, 4, 5))
  })
})

describe('delivery progress', () => {
  it.each([['placed', 0, 0], ['preparing', 1, 1 / 3], ['out', 2, 2 / 3], ['delivered', 3, 1]])('%s is stage %i', (status, idx, progress) => {
    expect(stageAt({ status })).toMatchObject({ idx, progress, done: idx === 3, cancelled: false })
  })
  it('cancelled orders are finished and flagged', () => {
    expect(stageAt({ status: 'cancelled' })).toMatchObject({ cancelled: true, done: true })
    expect(statusId({ status: 'cancelled' })).toBe('cancelled')
  })
  it('has the four stages in order', () => expect(STAGES.map((s) => s.id)).toEqual(['placed', 'preparing', 'out', 'delivered']))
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
