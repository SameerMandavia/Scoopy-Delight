import { describe, expect, it } from 'vitest'
import { numbers } from '../src/features/admin/components/StaffList'

const show = (page, pages) => numbers(page, pages).map((n) => (typeof n === 'string' ? '…' : n)).join(' ')

describe('page numbers under a list', () => {
  it('shows every number when there are few pages', () => { expect(show(1, 1)).toBe('1'); expect(show(1, 3)).toBe('1 2 3'); expect(show(3, 5)).toBe('1 2 3 4 5') })
  it('leaves out the ones far away', () => { expect(show(10, 20)).toBe('1 … 9 10 11 … 20'); expect(show(1, 20)).toBe('1 2 … 20'); expect(show(20, 20)).toBe('1 … 19 20') })
  it('never hides a single number', () => { expect(show(1, 4)).toBe('1 2 3 4'); expect(show(4, 20)).toBe('1 2 3 4 5 … 20') })
})
