import { describe, expect, it } from 'vitest'
import { STAGES, getOrder, saveOrder, stageAt, statusId } from '../src/utils/orders'

const T0 = 1_700_000_000_000
const order = (extra = {}) => ({ id: 'SD100', placedAt: T0, items: [], ...extra })

describe('delivery timeline', () => {
  it.each([[0, 0], [11, 0], [12, 1], [34, 1], [35, 2], [69, 2], [70, 3], [500, 3]])('after %is the stage is %i', (secs, idx) => {
    expect(stageAt(order(), T0 + secs * 1000).idx).toBe(idx)
  })
  it('progress runs 0..1 and is done only when delivered', () => {
    expect(stageAt(order(), T0).progress).toBe(0)
    expect(stageAt(order(), T0 + 35_000)).toMatchObject({ progress: 0.5, done: false })
    expect(stageAt(order(), T0 + 90_000)).toMatchObject({ progress: 1, done: true })
  })
  it('an admin override wins over the clock', () => {
    expect(stageAt(order({ status: 'out' }), T0).idx).toBe(2)
    expect(stageAt(order({ status: 'delivered' }), T0).done).toBe(true)
  })
  it('cancelled orders are finished and flagged', () => {
    expect(stageAt(order({ status: 'cancelled' }), T0)).toMatchObject({ cancelled: true, done: true })
    expect(statusId(order({ status: 'cancelled' }))).toBe('cancelled')
  })
  it('a clock earlier than the order never goes negative', () => expect(stageAt(order(), T0 - 5000).secs).toBe(0))
  it('has the four stages in order', () => expect(STAGES.map((s) => s.id)).toEqual(['placed', 'preparing', 'out', 'delivered']))
})

describe('order storage', () => {
  it('saves and finds an order by id, ignoring case and spaces', () => {
    saveOrder(order({ id: 'SD777' }))
    expect(getOrder(' sd777 ')?.id).toBe('SD777')
    expect(getOrder('SD000')).toBeNull()
  })
})
