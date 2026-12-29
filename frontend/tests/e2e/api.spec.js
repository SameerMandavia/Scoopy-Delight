import { expect, test } from '@playwright/test'
import { ADMIN, LEAK, PASSWORD, address, adminToken, auth, call, code, email, newCustomer, newKitchen, order, place, rules } from './client.js'

let admin, asha, ravi, kitchen
test.beforeAll(async () => { admin = await adminToken(); asha = await newCustomer('Asha Rao'); ravi = await newCustomer('Ravi Kumar'); kitchen = await newKitchen() })

const UNKNOWN = '00000000-0000-4000-8000-000000000000'
const long = (n) => 'x'.repeat(n)
const stock = async (id) => (await call('GET', '/api/flavours')).json.items.find((f) => f.id === id).stock
const setStatus = (codes, status, token = admin) => call('PATCH', '/api/admin/orders/status', { token, body: { codes, status } })
/** A refused request: right status, a readable reason, nothing internal. */
const refused = (r, status) => {
  expect(r.status, r.text.slice(0, 300)).toBe(status)
  expect(r.json?.detail, 'a clear message').toBeTruthy()
  expect(r.text).not.toMatch(LEAK)
}
const badRequest = (r) => refused(r, 400)

// ---------- who may call what ----------
const CUSTOMER = [
  ['GET', '/api/auth/me'], ['GET', '/api/me/addresses'], ['POST', '/api/me/addresses', address()], ['PUT', '/api/me/addresses/1', address()], ['DELETE', '/api/me/addresses/1'],
  ['GET', '/api/me/favourites'], ['PUT', '/api/me/favourites/mint-chip'], ['DELETE', '/api/me/favourites/mint-chip'],
  ['GET', '/api/me/notifications'], ['POST', '/api/me/notifications/read'], ['DELETE', '/api/me/notifications'], ['GET', '/api/me/points'], ['GET', '/api/orders/mine'],
  ['POST', '/api/flavours/mint-chip/reviews', { rating: 5, text: 'Lovely and minty' }], ['DELETE', `/api/reviews/${UNKNOWN}`],
]
const ADMIN_ONLY = [
  ['GET', '/api/admin/activity'], ['POST', '/api/admin/activity', { message: 'x' }], ['GET', '/api/admin/reports/overview'], ['GET', '/api/admin/customers'], ['GET', '/api/admin/messages'], ['GET', '/api/admin/messages/open'],
  ['PATCH', '/api/admin/flavours/mint-chip', { price: 1 }], ['POST', '/api/admin/flavours/reset'], ['GET', '/api/admin/order-alert'], ['PUT', '/api/admin/order-alert', { email: 'a@example.com' }], ['GET', '/api/admin/coupons'], ['POST', '/api/admin/coupons', { code: 'HACK', rules: rules() }],
  ['PUT', '/api/admin/coupons/SCOOP10', rules()], ['GET', '/api/admin/orders'], ['PATCH', '/api/admin/orders/status', { codes: ['X'], status: 'DELIVERED' }], ['GET', '/api/admin/orders/export'],
  ['POST', '/api/admin/sample-orders'], ['DELETE', '/api/admin/sample-orders'], ['PUT', '/api/admin/theme', { mode: 'auto', manual: 'classic', fallback: 'classic', schedule: [] }], ['DELETE', '/api/admin/theme'], ['PUT', '/api/admin/shop', {}],
  ['POST', '/api/admin/flavours', {}], ['PUT', '/api/admin/flavours/mint-chip', {}], ['PUT', '/api/admin/shop/closed', { message: 'x' }], ['DELETE', '/api/admin/shop/closed'], ['GET', '/api/admin/reports/details'],
  ['GET', '/api/admin/staff'], ['POST', '/api/admin/staff', { name: 'Hacker', email: 'h@example.com', password: PASSWORD }], ['PUT', `/api/admin/staff/${UNKNOWN}/password`, { password: PASSWORD }], ['DELETE', `/api/admin/staff/${UNKNOWN}`],
]
const KITCHEN = [['GET', '/api/admin/kitchen'], ['PATCH', '/api/admin/kitchen/SDXXXXXXXX', { status: 'READY' }]]
for (const [method, path, body] of [...CUSTOMER, ...ADMIN_ONLY, ...KITCHEN]) test(`auth: guest gets 401 - ${method} ${path}`, async () => refused(await call(method, path, { body }), 401))
for (const [method, path, body] of ADMIN_ONLY) test(`auth: kitchen login gets 403 - ${method} ${path}`, async () => refused(await call(method, path, { body, token: kitchen.token }), 403))
for (const [method, path, body] of [...ADMIN_ONLY, ...KITCHEN]) test(`auth: customer gets 403 - ${method} ${path}`, async () => refused(await call(method, path, { body, token: asha.token }), 403))
test('auth: a changed token is refused', async () => {
  const [h, p, s] = asha.token.split('.')
  const forged = Buffer.from(JSON.stringify({ ...JSON.parse(Buffer.from(p, 'base64url')), role: 'ADMIN' })).toString('base64url')
  refused(await call('GET', '/api/admin/orders', { token: `${h}.${forged}.${s}` }), 401)
  const none = Buffer.from('{"alg":"none"}').toString('base64url')
  refused(await call('GET', '/api/admin/orders', { token: `${none}.${forged}.` }), 401)
})

// ---------- /api/auth ----------
test('auth: sign up, me, refresh, log out', async () => {
  const mail = email()
  const up = await auth('signup', { name: 'New Person', email: `  ${mail.toUpperCase()} `, password: PASSWORD })
  expect(up.status).toBe(201)
  expect(up.json.user).toMatchObject({ name: 'New Person', email: mail, role: 'CUSTOMER' })
  const set = up.cookies.find((c) => c.startsWith('sd_refresh='))
  expect(set).toMatch(/HttpOnly/i); expect(set).toMatch(/SameSite=Strict/i); expect(set).toMatch(/Path=\/api\/auth/i)
  expect((await call('GET', '/api/auth/me', { token: up.json.accessToken })).json.email).toBe(mail)
  const first = set.split(';')[0]
  const second = await auth('refresh', undefined, first)
  expect(second.status).toBe(200)
  expect((await auth('refresh', undefined, first)).status).toBe(200) // again at once: the answer got lost (later is refused: see AuthTest.java)
  const again = await auth('login', { email: mail, password: PASSWORD })
  const cookie = again.cookies.find((c) => c.startsWith('sd_refresh=')).split(';')[0]
  const newer = (await auth('refresh', undefined, cookie)).cookies.find((c) => c.startsWith('sd_refresh=')).split(';')[0]
  expect((await auth('logout', undefined, newer)).status).toBe(204)
  for (const old of [cookie, newer]) refused(await auth('refresh', undefined, old), 401) // logged out means logged out
})
test('auth: nobody can sign up as admin', async () => {
  const r = await auth('signup', { name: 'Sneaky', email: email(), password: PASSWORD, role: 'ADMIN' })
  expect(r.json.user.role).toBe('CUSTOMER')
})
test('auth: wrong password and unknown email look the same', async () => {
  const a = await auth('login', { email: asha.email, password: 'Wrong1234' }), b = await auth('login', { email: email(), password: 'Wrong1234' })
  refused(a, 401); refused(b, 401); expect(a.json.detail).toBe(b.json.detail)
})
test('auth: posting without the CSRF token is refused', async () => refused(await call('POST', '/api/auth/login', { body: ADMIN }), 403))
test('auth: two sign-ups with one email at once make one account', async () => {
  const body = { name: 'Twin', email: email(), password: PASSWORD }
  expect((await Promise.all([auth('signup', body), auth('signup', body)])).map((r) => r.status).sort()).toEqual([201, 409])
})
for (const [name, body] of Object.entries({
  'nothing': {}, 'no name': { email: 'a@b.co', password: PASSWORD }, 'bad email': { name: 'Asha', email: 'nope', password: PASSWORD }, 'weak password': { name: 'Asha', email: 'a@b.co', password: 'short' },
  'name too long': { name: long(81), email: 'a@b.co', password: PASSWORD }, 'email too long': { name: 'Asha', email: `${long(260)}@b.co`, password: PASSWORD }, 'password too long': { name: 'Asha', email: 'a@b.co', password: `a1${long(80)}` },
  'wrong type': { name: { a: 1 }, email: ['x'], password: 5 }, 'NUL character in the name': { name: 'As\u0000ha', email: 'nul@example.com', password: PASSWORD },
})) test(`validation: signup - ${name}`, async () => badRequest(await auth('signup', body)))
for (const [name, body] of Object.entries({ nothing: {}, 'wrong type': { email: {}, password: [] }, 'too long': { email: long(300), password: long(300) } })) test(`validation: login - ${name}`, async () => badRequest(await auth('login', body)))

// ---------- menu ----------
test('flavours: list has the expected shape', async () => {
  const r = await call('GET', '/api/flavours')
  expect(r.status).toBe(200); expect(r.json.items.filter((f) => !f.hidden).length).toBeGreaterThanOrEqual(14)
  for (const f of r.json.items) expect(f).toMatchObject({ id: expect.any(String), name: expect.any(String), price: expect.any(Number), stock: expect.any(Number), soldOut: expect.any(Boolean), image: expect.any(String) })
})
test('flavours: change price and stock, read back, reset', async () => {
  const r = await call('PATCH', '/api/admin/flavours/kesar-pista-kulfi', { token: admin, body: { price: 150, stock: 7, soldOut: true } })
  expect(r.status).toBe(200)
  expect((await call('GET', '/api/flavours')).json.items.find((f) => f.id === 'kesar-pista-kulfi')).toMatchObject({ price: 150, stock: 7, soldOut: true })
  expect((await call('PATCH', '/api/admin/flavours/kesar-pista-kulfi', { token: admin, body: { price: 139, stock: 40, soldOut: false } })).status).toBe(200)
})
for (const [name, body] of Object.entries({ 'price 0': { price: 0 }, 'price too high': { price: 10000 }, 'negative stock': { stock: -1 }, 'text price': { price: 'abc' }, 'decimal price': { price: 99.5 }, 'huge number': { price: 1e12 } })) test(`validation: flavour - ${name}`, async () => {
  const r = await call('PATCH', '/api/admin/flavours/mint-chip', { token: admin, body })
  if (r.status < 300) await call('PATCH', '/api/admin/flavours/mint-chip', { token: admin, body: { price: 109, stock: 40, soldOut: false } }) // wrongly accepted: put it back for the other tests
  badRequest(r)
})
test('not found: unknown flavour', async () => refused(await call('PATCH', '/api/admin/flavours/nope', { token: admin, body: { price: 5 } }), 404))

// ---------- reviews ----------
test('reviews: write, read, no second one, only yours can be deleted', async () => {
  const text = 'Tastes like a cold garden. Lovely.'
  const made = await call('POST', '/api/flavours/rose-kulfi/reviews', { token: asha.token, body: { rating: 4, text } })
  expect(made.status).toBe(201); expect(made.json).toMatchObject({ rating: 4, text, mine: true })
  refused(await call('POST', '/api/flavours/rose-kulfi/reviews', { token: asha.token, body: { rating: 1, text } }), 409)
  const list = await call('GET', '/api/flavours/rose-kulfi/reviews')
  expect(list.json.items.find((r) => r.id === made.json.id)).toMatchObject({ mine: false }); expect(list.text).not.toContain(asha.id)
  expect((await call('GET', '/api/reviews/recent')).json[0]).toMatchObject({ flavourId: 'rose-kulfi' })
  refused(await call('DELETE', `/api/reviews/${made.json.id}`, { token: ravi.token }), 404)
  expect((await call('DELETE', `/api/reviews/${made.json.id}`, { token: asha.token })).status).toBe(204)
  expect((await call('GET', '/api/flavours/rose-kulfi/reviews')).text).not.toContain(made.json.id)
  refused(await call('DELETE', `/api/reviews/${made.json.id}`, { token: asha.token }), 404)
})
test('reviews: two at once make one', async () => {
  const send = () => call('POST', '/api/flavours/salted-caramel/reviews', { token: ravi.token, body: { rating: 5, text: 'Salty and sweet together' } })
  expect((await Promise.all([send(), send()])).map((r) => r.status).sort()).toEqual([201, 409])
})
for (const [name, body] of Object.entries({ nothing: {}, 'rating 0': { rating: 0, text: long(20) }, 'rating 6': { rating: 6, text: long(20) }, 'too short': { rating: 5, text: 'short' }, 'too long': { rating: 5, text: long(401) }, 'wrong type': { rating: 'five', text: [] }, 'NUL character': { rating: 5, text: 'long enough \u0000 text' } })) test(`validation: review - ${name}`, async () => badRequest(await call('POST', '/api/flavours/mint-chip/reviews', { token: asha.token, body })))
test('reviews: admins cannot write', async () => refused(await call('POST', '/api/flavours/mint-chip/reviews', { token: admin, body: { rating: 5, text: long(20) } }), 403))
test('not found: review for an unknown flavour', async () => refused(await call('POST', '/api/flavours/nope/reviews', { token: asha.token, body: { rating: 5, text: long(20) } }), 404))
test('not found: reviews OF an unknown flavour', async () => refused(await call('GET', '/api/flavours/nope/reviews'), 404))
test('not found: review id that is not an id', async () => { const r = await call('DELETE', '/api/reviews/abc', { token: asha.token }); expect([400, 404]).toContain(r.status); expect(r.text).not.toMatch(LEAK) })

// ---------- favourites ----------
test('favourites: add twice at once, read, remove', async () => {
  const add = () => call('PUT', '/api/me/favourites/mint-chip', { token: asha.token })
  expect((await Promise.all([add(), add()])).map((r) => r.status)).toEqual([204, 204])
  expect((await call('GET', '/api/me/favourites', { token: asha.token })).json).toEqual(['mint-chip'])
  expect((await call('GET', '/api/me/favourites', { token: ravi.token })).json).toEqual([])
  expect((await call('DELETE', '/api/me/favourites/mint-chip', { token: asha.token })).status).toBe(204)
  expect((await call('GET', '/api/me/favourites', { token: asha.token })).json).toEqual([])
  refused(await call('PUT', '/api/me/favourites/nope', { token: asha.token }), 404)
})

// ---------- addresses ----------
test('addresses: create, read, update, delete; one default; private', async () => {
  const c = await newCustomer()
  const a = await call('POST', '/api/me/addresses', { token: c.token, body: address() })
  expect(a.status).toBe(201); expect(a.json[0]).toMatchObject({ label: 'Home', isDefault: true })
  const id = a.json[0].id
  expect((await call('POST', '/api/me/addresses', { token: c.token, body: address({ label: 'Work', isDefault: true }) })).json.filter((x) => x.isDefault).map((x) => x.label)).toEqual(['Work'])
  expect((await call('PUT', `/api/me/addresses/${id}`, { token: c.token, body: address({ label: 'Old home' }) })).status).toBe(200)
  refused(await call('PUT', `/api/me/addresses/${id}`, { token: ravi.token, body: address() }), 404)
  await call('DELETE', `/api/me/addresses/${id}`, { token: ravi.token })
  expect((await call('GET', '/api/me/addresses', { token: c.token })).json.map((x) => x.label)).toEqual(['Work', 'Old home'])
  expect((await call('DELETE', `/api/me/addresses/${id}`, { token: c.token })).json).toHaveLength(1)
})
test('addresses: 12 at once stop at the limit of 10, one default', async () => {
  const c = await newCustomer()
  const all = await Promise.all(Array.from({ length: 12 }, (_, i) => call('POST', '/api/me/addresses', { token: c.token, body: address({ label: `P${i}`, isDefault: true }) })))
  expect(all.filter((r) => r.status === 201)).toHaveLength(10); expect(all.filter((r) => r.status === 409)).toHaveLength(2)
  expect((await call('GET', '/api/me/addresses', { token: c.token })).json.filter((x) => x.isDefault)).toHaveLength(1)
})
for (const [name, body] of Object.entries({ nothing: {}, 'bad phone': address({ phone: '123' }), 'bad PIN': address({ pin: '012345' }), 'label too long': address({ label: long(31) }), 'address too long': address({ address: long(301) }), 'wrong type': address({ phone: { a: 1 } }), 'NUL character': address({ address: '12 Rose\u0000 Lane, City' }) })) test(`validation: address - ${name}`, async () => badRequest(await call('POST', '/api/me/addresses', { token: asha.token, body })))
test('not found: deleting an unknown address', async () => refused(await call('DELETE', '/api/me/addresses/999999', { token: asha.token }), 404))

// ---------- orders ----------
test('orders: place, track, list; the server sets the price; guests see less', async () => {
  const before = await stock('mint-chip')
  const r = await place(order({ items: [{ flavourId: 'mint-chip', size: 'medium', qty: 2, toppings: ['nuts'], unit: 1, price: 1 }], coupon: 'scoop10' }), { token: asha.token })
  expect(r.status).toBe(201)
  expect(r.json).toMatchObject({ subtotal: 338, discount: 34, delivery: 49, total: 353, status: 'PLACED', coupon: 'SCOOP10' })
  expect(await stock('mint-chip')).toBe(before - 2)
  expect((await call('GET', '/api/orders/mine', { token: asha.token })).json.items[0].code).toBe(r.json.code)
  expect((await call('GET', `/api/orders/${r.json.code}`, { token: asha.token })).json.phone).toBe('9876543210')
  for (const token of [undefined, ravi.token]) { const seen = await call('GET', `/api/orders/${r.json.code}`, { token }); expect(seen.json.customerName).toBe('Asha'); expect(seen.text).not.toMatch(/9876543210|Rose Lane/) }
  expect((await setStatus([r.json.code], 'CANCELLED')).json).toEqual({ changed: 1 })
  expect(await stock('mint-chip')).toBe(before)
})
test('orders: the same order sent 5 times at once is one order', async () => {
  const key = crypto.randomUUID(), before = await stock('black-currant'), body = order({ items: [{ flavourId: 'black-currant', size: 'small', qty: 1 }] })
  const all = await Promise.all(Array.from({ length: 5 }, () => place(body, { key })))
  expect(all.map((r) => r.status).sort()).toEqual([200, 200, 200, 200, 201]); expect(new Set(all.map((r) => r.json.code)).size).toBe(1)
  expect(await stock('black-currant')).toBe(before - 1)
  refused(await place(order(), { key }), 422)
})
test('orders: 10 buyers, 3 scoops left', async () => {
  await call('PATCH', '/api/admin/flavours/salted-caramel', { token: admin, body: { stock: 3 } })
  const all = await Promise.all(Array.from({ length: 10 }, () => place(order({ items: [{ flavourId: 'salted-caramel', size: 'small', qty: 1 }] }))))
  expect(all.filter((r) => r.status === 201)).toHaveLength(3); expect(all.filter((r) => r.status === 409)).toHaveLength(7); expect(await stock('salted-caramel')).toBe(0)
  await call('PATCH', '/api/admin/flavours/salted-caramel', { token: admin, body: { stock: 40, soldOut: false } })
})
for (const [name, body] of Object.entries({
  'nothing': {}, 'empty cart': order({ items: [] }), 'qty 0': order({ items: [{ flavourId: 'mint-chip', size: 'small', qty: 0 }] }), 'qty 11': order({ items: [{ flavourId: 'mint-chip', size: 'small', qty: 11 }] }),
  'huge qty': order({ items: [{ flavourId: 'mint-chip', size: 'small', qty: 1e12 }] }), 'unknown flavour': order({ items: [{ flavourId: 'nope', size: 'small', qty: 1 }] }), 'unknown size': order({ items: [{ flavourId: 'mint-chip', size: 'giant', qty: 1 }] }),
  'unknown topping': order({ items: [{ flavourId: 'mint-chip', size: 'small', qty: 1, toppings: ['gold'] }] }), 'null topping': order({ items: [{ flavourId: 'mint-chip', size: 'small', qty: 1, toppings: [null] }] }), 'null item': order({ items: [null] }),
  '31 items': order({ items: Array(31).fill({ flavourId: 'mint-chip', size: 'small', qty: 1 }) }), 'bad phone': order({ phone: 'abc' }), 'short address': order({ address: 'x' }), 'long name': order({ customerName: long(81) }), 'wrong types': order({ items: 'two', phone: 5 }),
  'unknown coupon': order({ coupon: 'NOPE' }), 'bad delivery time': order({ slotStart: 'tomorrow' }), 'points as guest': order({ usePoints: true }), 'sundae without scoops': order({ items: [{ flavourId: 'custom-sundae', size: 'large', qty: 1 }] }),
  'NUL character in the name': order({ customerName: 'As\u0000ha' }), 'NUL character in the coupon': order({ coupon: 'A\u0000B' }),
})) test(`validation: order - ${name}`, async () => badRequest(await place(body)))
test('validation: order without or with a bad Idempotency-Key', async () => { badRequest(await call('POST', '/api/orders', { body: order() })); badRequest(await place(order(), { key: 'abc' })) })
test('orders: price changed meanwhile', async () => refused(await place(order({ expectedTotal: 1 })), 409))
test('orders: admins cannot buy', async () => refused(await place(order(), { token: admin }), 403))
test('orders: only the person who ordered can cancel, and only once', async () => {
  const cancel = (code, body, token) => call('POST', `/api/orders/${code}/cancel`, { body, token }), key = crypto.randomUUID()
  const guest = (await place(order(), { key })).json.code
  refused(await cancel(guest, {}), 403); refused(await cancel(guest, { key: crypto.randomUUID() }), 403); badRequest(await cancel(guest, { key: 'abc' }))
  expect((await cancel(guest, { key })).json).toMatchObject({ status: 'CANCELLED', cancelledByCustomer: true }); expect((await cancel(guest, { key })).status).toBe(200)
  const mine = (await place(order(), { token: asha.token, key })).json?.code // a used key is refused
  expect(mine).toBeUndefined()
  const own = (await place(order(), { token: asha.token })).json.code
  refused(await cancel(own, {}), 403); expect((await cancel(own, {}, asha.token)).json.status).toBe('CANCELLED')
  const started = (await place(order(), { token: asha.token })).json.code
  await call('PATCH', '/api/admin/orders/status', { token: admin, body: { codes: [started], status: 'PREPARING' } }); refused(await cancel(started, {}, asha.token), 409)
  refused(await cancel('SDNOTHERE', { key }), 404)
})
test('coupons: only for chosen categories or flavours', async () => {
  const c = code(), make = (over) => call('POST', '/api/admin/coupons', { token: admin, body: { code: c, rules: rules(over) } })
  badRequest(await make({ categories: ['Pizza'] })); badRequest(await make({ flavours: ['nope'] })); badRequest(await make({ categories: ['Kulfi'], flavours: ['mint-chip'] }))
  expect((await make({ categories: ['Kulfi'] })).status).toBe(201)
  badRequest(await place(order({ coupon: c })))
  expect((await place(order({ coupon: c, items: [{ flavourId: 'mint-chip', size: 'small', qty: 1 }, { flavourId: 'rose-kulfi', size: 'small', qty: 1 }] }))).json).toMatchObject({ subtotal: 238, discount: 26 })
})
test('not found: unknown order', async () => refused(await call('GET', '/api/orders/SDNOTHERE'), 404))
test('not found: order number with a NUL character', async () => { const r = await call('GET', '/api/orders/SD%00X'); expect(r.status, r.text).toBeLessThan(500) })

// ---------- slots, points, coupons ----------
test('slots: shape, booking, limit', async () => {
  const r = await call('GET', '/api/slots')
  expect(r.json).toMatchObject({ openNow: expect.any(Boolean), slots: expect.any(Array) })
  const s = r.json.slots.at(-1)
  const all = await Promise.all(Array.from({ length: s.left + 3 }, () => place(order({ slotStart: s.start, items: [{ flavourId: 'vanilla-bean', size: 'small', qty: 1 }] }))))
  expect(all.filter((x) => x.status === 201)).toHaveLength(s.left); expect(all.filter((x) => x.status === 409)).toHaveLength(3)
  expect((await call('GET', '/api/slots')).json.slots.at(-1).left).toBe(0)
  await setStatus(all.filter((x) => x.status === 201).map((x) => x.json.code), 'CANCELLED')
  expect((await call('GET', '/api/slots')).json.slots.at(-1).left).toBe(s.left)
  refused(await place(order({ slotStart: '2020-01-01T06:00:00Z' })), 409)
})
test('points: earn, spend once, get back', async () => {
  const c = await newCustomer(), points = async () => (await call('GET', '/api/me/points', { token: c.token })).json
  expect(await points()).toEqual({ balance: 0, history: [] })
  const first = (await place(order({ items: [{ flavourId: 'mint-chip', size: 'large', qty: 2 }] }), { token: c.token })).json // 378
  await setStatus([first.code], 'DELIVERED'); expect((await points()).balance).toBe(37)
  const two = await Promise.all([1, 2].map(() => place(order({ usePoints: true, expectedTotal: 121 }), { token: c.token })))
  expect(two.map((r) => r.status).sort()).toEqual([201, 409]); expect((await points()).balance).toBe(0)
  await setStatus([two.find((r) => r.status === 201).json.code], 'CANCELLED')
  expect((await points()).balance).toBe(37); expect((await points()).history.map((h) => h.kind)).toEqual(['RETURNED', 'USED', 'EARNED'])
})
test('coupons: create, read, edit, limit, switch off', async () => {
  const c = code()
  expect((await call('POST', '/api/admin/coupons', { token: admin, body: { code: c.toLowerCase(), rules: rules({ usageLimit: 1, minOrder: 100 }) } })).status).toBe(201)
  expect((await call('GET', `/api/coupons/${c}`)).json).toEqual({ code: c, percent: 20, minOrder: 100, title: '', description: '', categories: [], flavours: [] })
  expect((await Promise.all([1, 2, 3].map(() => place(order({ coupon: c }))))).map((r) => r.status).sort()).toEqual([201, 409, 409])
  refused(await call('GET', `/api/coupons/${c}`), 409)
  expect((await call('PUT', `/api/admin/coupons/${c}`, { token: admin, body: rules({ active: false }) })).json).toMatchObject({ active: false, used: 1 })
  badRequest(await call('GET', `/api/coupons/${c}`))
  refused(await call('PUT', '/api/admin/coupons/NOPE', { token: admin, body: rules() }), 404)
})
test('coupons: creating the same one twice at once', async () => {
  const c = code(), send = () => call('POST', '/api/admin/coupons', { token: admin, body: { code: c, rules: rules() } })
  expect((await Promise.all([send(), send()])).map((r) => r.status).sort()).toEqual([201, 409])
})
for (const [name, body] of Object.entries({ nothing: {}, 'no rules': { code: 'ABC' }, 'code with spaces': { code: 'A B C', rules: rules() }, 'code too long': { code: long(21), rules: rules() }, '0 percent': { code: 'ABC', rules: rules({ percent: 0 }) }, '91 percent': { code: 'ABC', rules: rules({ percent: 91 }) }, 'negative minimum': { code: 'ABC', rules: rules({ minOrder: -1 }) }, 'limit 0': { code: 'ABC', rules: rules({ usageLimit: 0 }) }, 'date in the past': { code: 'ABC', rules: rules({ expiresOn: '2020-01-01' }) }, 'date that does not exist': { code: 'ABC', rules: rules({ expiresOn: '2027-02-31' }) }, 'far future date': { code: code(), rules: rules({ expiresOn: '+999999999-12-31' }) } })) test(`validation: coupon - ${name}`, async () => badRequest(await call('POST', '/api/admin/coupons', { token: admin, body })))
test('not found: unknown coupon', async () => { const r = await call('GET', '/api/coupons/NOPE'); expect([400, 404]).toContain(r.status); expect(r.text).not.toMatch(LEAK) })

// ---------- notifications ----------
test('notifications: arrive, read, clear, private', async () => {
  const c = await newCustomer(); const o = (await place(order(), { token: c.token })).json
  await setStatus([o.code], 'PREPARING')
  const list = (await call('GET', '/api/me/notifications', { token: c.token })).json
  expect(list.map((x) => [x.orderId, x.status, x.read])).toEqual([[o.code, 'preparing', false], [o.code, 'placed', false]])
  expect((await call('POST', '/api/me/notifications/read', { token: c.token })).status).toBe(204)
  expect((await call('GET', '/api/me/notifications', { token: c.token })).json.every((x) => x.read)).toBe(true)
  expect((await call('DELETE', '/api/me/notifications', { token: c.token })).status).toBe(204)
  expect((await call('GET', '/api/me/notifications', { token: c.token })).json).toEqual([])
})

// ---------- admin ----------
test('admin orders: search, filter, paging, CSV, wrong step', async () => {
  const name = `Zed${Date.now()}`, o = (await place(order({ customerName: name }))).json, find = (q) => call('GET', `/api/admin/orders?${q}`, { token: admin })
  expect((await find(`q=${name.toLowerCase()}`)).json).toMatchObject({ total: 1, items: [{ code: o.code }] })
  expect((await find(`q=${name}&status=DELIVERED`)).json.total).toBe(0)
  expect((await find('q=%25')).json.total).toBe(0)
  expect((await find('size=2&page=1')).json.items).toHaveLength(2)
  const csv = await call('GET', `/api/admin/orders/export?q=${name}`, { token: admin })
  expect(csv.headers.get('content-type')).toContain('text/csv'); expect(csv.text).toContain(name)
  expect((await setStatus([o.code], 'CANCELLED')).status).toBe(200)
  refused(await setStatus([o.code], 'DELIVERED'), 409)
  refused(await setStatus(['SDNOPE'], 'DELIVERED'), 404)
})
test('admin orders: marking twice at once changes once', async () => {
  const c = await newCustomer(), o = (await place(order(), { token: c.token })).json
  const both = await Promise.all([setStatus([o.code], 'DELIVERED'), setStatus([o.code], 'DELIVERED')])
  expect(both.map((r) => r.json.changed).sort()).toEqual([0, 1]); expect((await call('GET', '/api/me/points', { token: c.token })).json.history).toHaveLength(1)
})
for (const [name, body] of Object.entries({ nothing: {}, 'no codes': { codes: [], status: 'OUT' }, 'unknown status': { codes: ['A'], status: 'EATEN' }, '101 codes': { codes: Array(101).fill('A'), status: 'OUT' }, 'wrong type': { codes: 'A', status: 1 } })) test(`validation: order status - ${name}`, async () => badRequest(await call('PATCH', '/api/admin/orders/status', { token: admin, body })))
for (const q of ['orders?status=BOGUS', 'orders/export?zone=Mars/Base', 'reports/overview?unit=year', 'reports/overview?from=yesterday', 'reports/overview?zone=Mars/Base', 'reports/overview?from=%2B999999999-12-31T23:59:59Z', 'reports/overview?zone=UTC%2B5', 'orders?q=%00']) test(`validation: admin query - ${q}`, async () => badRequest(await call('GET', `/api/admin/${q}`, { token: admin })))
for (const p of ['orders', 'customers', 'activity']) for (const q of ['page=-1', 'size=0', 'size=100000', 'page=2147483647', 'page=99999999999', 'page=abc']) test(`admin: odd page numbers never crash - ${p}?${q}`, async () => {
  const r = await call('GET', `/api/admin/${p}?${q}`, { token: admin })
  expect(r.status, r.text.slice(0, 200)).toBeLessThan(500); expect(r.text).not.toMatch(LEAK)
})
test('admin report, customers, activity: shape', async () => {
  const r = (await call('GET', '/api/admin/reports/overview?unit=day', { token: admin })).json
  expect(r).toMatchObject({ points: expect.any(Array), statusCounts: expect.any(Object), topFlavours: expect.any(Array), savings: { coupons: expect.any(Number), points: expect.any(Number) }, lowStock: expect.any(Array) })
  const c = await call('GET', '/api/admin/customers', { token: admin }); expect(c.json.items[0]).toMatchObject({ email: expect.any(String) }); expect(c.text).not.toMatch(/password|hash/i)
  const m = `note ${Date.now()}`; expect((await call('POST', '/api/admin/activity', { token: admin, body: { message: m } })).status).toBe(201)
  expect((await call('GET', '/api/admin/activity', { token: admin })).text).toContain(m)
  for (const message of ['', long(501), { a: 1 }]) badRequest(await call('POST', '/api/admin/activity', { token: admin, body: { message } }))
})
test('admin: sample orders come and go without touching stock', async () => {
  const count = async () => (await call('GET', '/api/admin/orders', { token: admin })).json.total, s = await stock('vanilla-bean'), n = await count()
  expect((await call('POST', '/api/admin/sample-orders', { token: admin })).status).toBe(201); expect(await count()).toBe(n + 24)
  expect((await call('DELETE', '/api/admin/sample-orders', { token: admin })).status).toBe(204); expect(await count()).toBe(n); expect(await stock('vanilla-bean')).toBe(s)
})
test('theme: save, read by everyone, reset', async () => {
  const body = { mode: 'manual', manual: 'rainy', fallback: 'classic', schedule: [{ season: 'diwali', start: '10-30', end: '11-12' }] }
  expect((await call('PUT', '/api/admin/theme', { token: admin, body })).status).toBe(204); expect((await call('GET', '/api/theme')).json).toEqual(body)
  expect((await call('DELETE', '/api/admin/theme', { token: admin })).status).toBe(204); expect((await call('GET', '/api/theme')).status).toBe(204)
})
for (const [name, over] of Object.entries({ 'wrong mode': { mode: 'magic' }, 'script as name': { manual: '<script>' }, 'no schedule': { schedule: null }, 'impossible date': { schedule: [{ season: 'diwali', start: '99-99', end: '11-12' }] }, 'theme that does not exist': { manual: 'zzz' } })) test(`validation: theme - ${name}`, async () => {
  const r = await call('PUT', '/api/admin/theme', { token: admin, body: { mode: 'auto', manual: 'classic', fallback: 'classic', schedule: [], ...over } })
  if (r.status < 300) await call('DELETE', '/api/admin/theme', { token: admin })
  badRequest(r)
})

// ---------- protocol ----------
test('protocol: broken JSON, wrong method, wrong content type, unknown path', async () => {
  badRequest(await call('POST', '/api/orders', { raw: '{oops', headers: { 'Idempotency-Key': crypto.randomUUID() } }))
  refused(await call('DELETE', '/api/orders/mine', { token: asha.token }), 403) // closed by default
  refused(await call('PUT', '/api/admin/orders', { token: admin }), 405)
  refused(await call('POST', '/api/orders', { raw: 'a=b', headers: { 'Content-Type': 'text/plain', 'Idempotency-Key': crypto.randomUUID() } }), 415)
  expect((await call('GET', '/api/nope')).status).toBeLessThan(500)
  refused(await call('GET', '/api/admin/nope', { token: admin }), 404)
})
test('protocol: security headers, and nobody guesses passwords quickly', async () => {
  const h = (await call('GET', '/api/flavours')).headers
  expect(h.get('x-content-type-options')).toBe('nosniff'); expect(h.get('x-frame-options')).toBe('DENY'); expect(h.get('content-security-policy')).toContain("default-src 'none'")
  const mail = email(), seen = []
  for (let i = 0; i < 6; i++) seen.push((await auth('login', { email: mail, password: 'Wrong1234' })).status)
  expect(seen).toEqual([401, 401, 401, 401, 401, 429])
})

// ---------- flavours, closing, kitchen logins, reports ----------
const flavourForm = (over = {}) => ({ name: `Test ${code()}`, nameHi: 'परीक्षा', category: 'Classic', description: 'A flavour that a test has made.', descriptionHi: 'परीक्षा का फ़्लेवर', color: '#aabbcc', bestseller: false, vegan: false, eggless: true, nutFree: true, photo: null, price: 120, stock: 9, ...over })
test('flavours: add, order, edit, take off the menu', async () => {
  const made = await call('POST', '/api/admin/flavours', { token: admin, body: flavourForm() }); expect(made.status, made.text).toBeLessThan(300)
  const id = made.json.id, buy = () => place(order({ items: [{ flavourId: id, size: 'small', qty: 1 }] }))
  try {
    expect((await buy()).status).toBe(201); expect(await stock(id)).toBe(8)
    refused(await call('POST', '/api/admin/flavours', { token: admin, body: flavourForm({ name: made.json.name.toLowerCase() }) }), 409)
    const edited = await call('PUT', `/api/admin/flavours/${id}`, { token: admin, body: flavourForm({ name: made.json.name, nutFree: false, price: 1, stock: 1 }) })
    expect(edited.json).toMatchObject({ id, nutFree: false, price: 120, stock: 8 }) // price and stock are not part of this form
  } finally { await call('PATCH', `/api/admin/flavours/${id}`, { token: admin, body: { hidden: true } }) }
  expect((await buy()).status).toBeGreaterThanOrEqual(400); expect(await stock(id)).toBe(8)
})
for (const [name, over] of Object.entries({ 'no name': { name: ' ' }, 'unknown category': { category: 'Soup' }, 'allergy not answered': { nutFree: null }, 'vegan with egg': { vegan: true, eggless: false }, 'not a photo': { photo: 'aGVsbG8=' }, 'bad colour': { color: 'red' } })) test(`validation: new flavour - ${name}`, async () => badRequest(await call('POST', '/api/admin/flavours', { token: admin, body: flavourForm(over) })))
test('closing: no orders and no times until the shop opens again', async () => {
  try {
    expect((await call('PUT', '/api/admin/shop/closed', { token: admin, body: { message: 'Back soon', until: null } })).status).toBe(200)
    expect((await call('GET', '/api/shop')).json.closed).toMatchObject({ message: 'Back soon' })
    const no = await place(order()); expect(no.status).toBeGreaterThanOrEqual(400); expect(no.status).toBeLessThan(500); expect(no.json.detail).toBeTruthy()
  } finally { await call('DELETE', '/api/admin/shop/closed', { token: admin }) }
  expect((await call('GET', '/api/shop')).json.closed ?? null).toBeNull(); expect((await place(order())).status).toBe(201)
})
test('validation: closing until a time that is over', async () => badRequest(await call('PUT', '/api/admin/shop/closed', { token: admin, body: { message: '', until: '2020-01-01T11:00' } })))
test('kitchen login: sees the order without customer or price, moves it, and is out at once when removed', async () => {
  const k = await newKitchen(), o = (await place(order({ customerName: 'Secret Person', phone: '9811122233' }))).json
  const seen = await call('GET', '/api/admin/kitchen', { token: k.token }), mine = seen.json.find((x) => x.code === o.code)
  expect(mine.items[0].name).toBeTruthy(); expect(seen.text).not.toMatch(/Secret Person|9811122233|Rose Lane|560038|"(?:price|total|phone|address|customerName)"/)
  const move = (status) => call('PATCH', `/api/admin/kitchen/${o.code}`, { token: k.token, body: { status } })
  expect((await move('PREPARING')).status).toBe(204); refused(await move('CANCELLED'), 409)
  refused(await place(order(), { token: k.token }), 403)
  expect((await call('DELETE', `/api/admin/staff/${k.id}`, { token: admin })).status).toBe(204)
  refused(await call('GET', '/api/admin/kitchen', { token: k.token }), 401); refused(await auth('login', { email: k.email, password: PASSWORD }), 401)
})
test('kitchen login: an admin account cannot be changed or removed there', async () => {
  const me = (await call('GET', '/api/admin/staff', { token: admin })).json.find((u) => u.role === 'ADMIN')
  refused(await call('DELETE', `/api/admin/staff/${me.id}`, { token: admin }), 404); refused(await call('PUT', `/api/admin/staff/${me.id}/password`, { token: admin, body: { password: PASSWORD } }), 404)
})
test('reports: a coupon and a repeat customer are counted', async () => {
  const read = async () => (await call('GET', '/api/admin/reports/details?zone=Asia/Kolkata', { token: admin })).json, c = code(), phone = `98${String(Date.now()).slice(-8)}`
  await call('POST', '/api/admin/coupons', { token: admin, body: { code: c, rules: rules({ percent: 10 }) } })
  expect((await place(order({ phone, coupon: c }))).status).toBe(201); const before = await read()
  expect(before.coupons.find((x) => x.code === c)).toMatchObject({ orders: 1 })
  expect((await place(order({ phone }))).status).toBe(201); const after = await read()
  expect(after.loyalty.returning).toBeGreaterThan(before.loyalty.returning); expect(after.busy.length).toBeGreaterThan(0)
})
