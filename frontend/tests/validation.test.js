import { describe, expect, it } from 'vitest'
import { validateCheckout, validateContact } from '../src/shared/utils/validation'

const good = { name: 'Asha Rao', phone: '9876543210', address: '12 MG Road, Indiranagar', pin: '560001' }

describe('validateCheckout', () => {
  it('accepts a good form', () => expect(validateCheckout(good)).toEqual({}))
  it('requires every field', () => {
    const e = validateCheckout({ name: '', phone: '', address: '', pin: '' })
    expect(Object.keys(e).sort()).toEqual(['address', 'name', 'phone', 'pin'])
  })
  it('name needs 2+ characters', () => expect(validateCheckout({ ...good, name: 'A' }).name).toMatch(/at least 2/))
  it.each(['5876543210', '987654321', '98765432100', '98765 43210', 'abcdefghij'])('rejects mobile %s', (phone) => {
    expect(validateCheckout({ ...good, phone }).phone).toBeTruthy()
  })
  it.each(['6000000000', '7000000000', '8000000000', '9999999999'])('accepts mobile %s', (phone) => {
    expect(validateCheckout({ ...good, phone }).phone).toBeUndefined()
  })
  it('address needs 10+ characters', () => expect(validateCheckout({ ...good, address: 'Short 1' }).address).toBeTruthy())
  it.each(['012345', '56000', '5600011', '56A001'])('rejects PIN %s', (pin) => expect(validateCheckout({ ...good, pin }).pin).toBeTruthy())
  it('trims spaces before checking', () => expect(validateCheckout({ ...good, phone: ' 9876543210 ', pin: ' 560001 ' })).toEqual({}))
})

describe('validateContact', () => {
  const ok = { name: 'Asha', email: 'asha@example.com', message: 'Hello, do you deliver on Sundays?' }
  it('accepts a good form', () => expect(validateContact(ok)).toEqual({}))
  it('rejects a bad email', () => expect(validateContact({ ...ok, email: 'asha@' }).email).toBeTruthy())
  it('message needs 10+ characters', () => expect(validateContact({ ...ok, message: 'Hi there' }).message).toBeTruthy())
  it('requires all fields', () => expect(Object.keys(validateContact({ name: '', email: '', message: '' })).length).toBe(3))
})
