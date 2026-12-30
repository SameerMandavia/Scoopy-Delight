import { expect, it } from 'vitest'
import { canDraw3D } from '../src/features/sundae/useCone3D'
import { daysToChristmas } from '../src/features/seasons/christmas'

it('counts down to Christmas, and stops right after it', () => {
  const on = (m, d) => daysToChristmas(new Date(2026, m - 1, d, 15))
  expect(on(12, 20)).toBe(5); expect(on(12, 24)).toBe(1); expect(on(12, 25)).toBe(0)
  expect(on(12, 26)).toBe(null); expect(on(12, 31)).toBe(null); expect(on(1, 5)).toBe(null); expect(on(11, 1)).toBe(54)
})
it('keeps the flat cone on weak phones, slow networks and when saving data', () => {
  const good = { deviceMemory: 8, hardwareConcurrency: 8 }
  for (const nav of [{ ...good, connection: { saveData: true } }, { ...good, connection: { effectiveType: '3g' } }, { ...good, deviceMemory: 2 }, { ...good, hardwareConcurrency: 2 }]) expect(canDraw3D(nav)).toBe(false)
})
