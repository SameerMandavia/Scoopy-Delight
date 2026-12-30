import { describe, expect, it } from 'vitest'
import { byDay, slotLabel, slotTime } from '../src/shared/utils/slots'

describe('delivery slots', () => {
  it('shows shop time for ISO text and for numbers', () => {
    expect(slotTime('2026-12-28T11:30:00Z')).toBe('5 pm – 6 pm')
    expect(slotTime(Date.parse('2026-12-28T06:30:00Z'))).toBe('12 pm – 1 pm')
    expect(slotLabel('2026-12-28T11:30:00Z')).toBe('28 Dec, 5 pm – 6 pm')
  })
  it('splits today and tomorrow at midnight in India, not in UTC', () => {
    const now = Date.parse('2026-12-27T19:00:00Z') // 28 Dec 00:30 in India
    const slots = [{ start: '2026-12-28T05:30:00Z' }, { start: '2026-12-29T05:30:00Z' }]
    expect(byDay(slots, now)).toEqual({ today: [slots[0]], tomorrow: [slots[1]] })
  })
})
