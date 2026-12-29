import { AxeBuilder } from '@axe-core/playwright'
import fs from 'node:fs'
import { PASSWORD, address, adminToken, auth, call, code, email, newCustomer, order, place, rules } from './client.js'
import { addFromMenu, asAdmin, asCustomer, asKitchen, expect, fillDelivery, flavour, isPhone, payButton, placed, test } from './ui.js'

test.describe.configure({ mode: 'parallel' }) // every test makes its own customer, so they can run side by side
const setStatus = async (c, status) => call('PATCH', '/api/admin/orders/status', { token: await adminToken(), body: { codes: [c], status } })
const fullMenu = (cards) => expect.poll(() => cards.count()).toBeGreaterThanOrEqual(14) // another test may add a flavour for a moment
const h1 = (page) => page.locator('main h1, #main h1, h1').first()

// ---------- accounts ----------
test('sign up, stay logged in after a reload, log out, log in', async ({ page, watch }) => {
  watch.allow(/HTTP 401 POST .*\/auth\/login/)
  const mail = email()
  await page.goto('/signup')
  await page.locator('#name').fill('Meera Shah'); await page.locator('#email').fill(mail); await page.locator('#password').fill(PASSWORD); await page.locator('#confirm').fill(PASSWORD)
  await page.locator('form button[type=submit]').last().click()
  await expect(page).not.toHaveURL(/signup/)
  await page.goto('/account'); await expect(h1(page)).toHaveText('Hi, Meera!')
  await page.reload(); await expect(h1(page)).toHaveText('Hi, Meera!')
  await page.getByRole('button', { name: 'Log out' }).click()
  await expect(page.getByRole('button', { name: 'Log out' })).toHaveCount(0)
  await page.waitForTimeout(500)
  await page.goto('/account'); await expect(page).toHaveURL(/\/login/)
  await page.locator('#email').fill(mail); await page.locator('#password').fill('Wrong1234'); await page.locator('form button[type=submit]').last().click()
  await expect(page.getByRole('alert').first()).toContainText(/password/i)
  await page.locator('#password').fill(PASSWORD); await page.locator('form button[type=submit]').last().click()
  await expect(page).toHaveURL(/\/account/) // back to the page they wanted
})
for (const reducedMotion of ['reduce', 'no-preference']) test(`log out goes to the home page (motion: ${reducedMotion})`, async ({ page }) => {
  await asCustomer(page); await page.emulateMedia({ reducedMotion }); await page.goto('/account'); await page.getByRole('button', { name: 'Log out' }).click()
  await expect(page.getByRole('button', { name: 'Log out' })).toHaveCount(0); await page.waitForTimeout(1500)
  await expect(page).toHaveURL(/\/$/)
})
test('leaving a page while the login is being renewed does not log you out', async ({ page, watch }) => {
  watch.allow(/\/auth\/refresh/) // the last line below reports it more clearly
  await asCustomer(page)
  // The server swaps the login cookie, but the page is reloaded before the answer (with the new cookie) arrives.
  // This happens with a quick double reload or a lost mobile connection. The request is made outside the browser, so the browser misses the answer.
  let swapped; const done = new Promise((ok) => { swapped = ok })
  await page.route('**/api/auth/refresh', async (route) => { const old = (await page.context().cookies(`${process.env.E2E_URL}/api/auth/refresh`)).find((c) => c.name === 'sd_refresh'); swapped((await auth('refresh', undefined, `sd_refresh=${old.value}`)).status) }, { times: 1 })
  await page.reload({ waitUntil: 'commit' }); expect(await done).toBe(200)
  await page.reload(); await expect(page.getByRole('heading', { name: 'Hi, Asha!' })).toBeVisible()
})
test('sign up: errors next to the fields, email already used', async ({ page, watch }) => {
  watch.allow(/HTTP 409 POST .*\/auth\/signup/)
  const c = await newCustomer()
  await page.goto('/signup'); await page.locator('form button[type=submit]').last().click()
  await expect(page.locator('.is-invalid').first()).toBeFocused(); expect(await page.locator('.is-invalid').count()).toBeGreaterThanOrEqual(3)
  await page.locator('#name').fill('Meera Shah'); await page.locator('#email').fill(c.email); await page.locator('#password').fill(PASSWORD); await page.locator('#confirm').fill('Other1234')
  await page.locator('form button[type=submit]').last().click(); await expect(page.locator('#confirm')).toHaveClass(/is-invalid/)
  await page.locator('#confirm').fill(PASSWORD); await page.locator('form button[type=submit]').last().click()
  await expect(page.getByRole('alert').filter({ hasText: 'already exists' })).toBeVisible()
})
test('sign up: the password rule is shown before you type', async ({ page }) => {
  await page.goto('/signup'); await expect(page.getByText('At least 8 characters, with a letter and a number.')).toBeVisible()
})
test('admin page: guest goes to login, customer is refused', async ({ page }) => {
  await page.goto('/admin'); await expect(page).toHaveURL(/\/login/)
  await asCustomer(page); await page.goto('/admin'); await expect(h1(page)).toHaveText('Admins only')
})

// ---------- moving around ----------
test('every link in the header, menu and footer opens a page', async ({ page }) => {
  test.slow() // opens about 20 pages, one after the other
  await page.goto('/'); if (isPhone(page)) await page.getByRole('button', { name: 'Open menu' }).click()
  const links = [...new Set(await page.locator('a[href^="/"]').evaluateAll((as) => as.map((a) => a.getAttribute('href').split('#')[0])))]
  expect(links.length).toBeGreaterThan(6)
  for (const href of links) { await page.goto(href); await expect(h1(page), href).toBeVisible(); await expect(h1(page), href).not.toContainText('404') }
})
test('clicking to another page; unknown pages; unknown flavour', async ({ page }) => {
  await page.goto('/')
  if (isPhone(page)) await page.getByRole('navigation', { name: 'Quick navigation' }).getByRole('link', { name: 'Menu' }).click()
  else await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Menu', exact: true }).click()
  await expect(page).toHaveURL(/\/menu$/); await page.goBack(); await expect(page).toHaveURL(/\/$/)
  for (const p of ['/nope', '/menu/nope']) { await page.goto(p); await expect(h1(page)).toContainText('404') }
})
test('no page is wider than the screen', async ({ page }) => {
  for (const p of ['/', '/menu', '/menu/mint-chip', '/cart', '/build', '/login', '/signup', '/track', '/wishlist', '/about', '/contact']) {
    await page.goto(p); await expect(h1(page)).toBeVisible()
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), p).toBeLessThanOrEqual(0)
  }
})
test('language and dark mode stay after a reload', async ({ page }) => {
  await page.goto('/'); if (isPhone(page)) await page.getByRole('button', { name: 'Open menu' }).click()
  await page.getByRole('button', { name: /Change language/ }).first().click(); await expect(page.locator('html')).toHaveAttribute('lang', 'hi')
  const theme = () => page.evaluate(() => document.documentElement.getAttribute('data-bs-theme') ?? document.documentElement.dataset.theme)
  const before = await theme(); await page.locator('button[data-tip="डार्क मोड"], button[data-tip="लाइट मोड"]').locator('visible=true').first().click()
  await expect.poll(theme).not.toBe(before); const after = await theme()
  await page.reload(); await expect(page.locator('html')).toHaveAttribute('lang', 'hi'); expect(await theme()).toBe(after)
})

// ---------- menu ----------
test('menu: search, filter, sort, nothing found', async ({ page }) => {
  await page.goto('/menu'); const cards = page.locator('.fl-card'); await fullMenu(cards)
  await page.locator('#search').fill('kulfi'); await expect(cards).toHaveCount(2)
  await page.locator('#search').fill('zzzz'); await expect(page.getByText('No flavours found')).toBeVisible()
  await page.getByRole('button', { name: 'Clear filters' }).first().click(); await fullMenu(cards)
  await page.getByRole('group', { name: 'Filter by category' }).getByRole('button').nth(1).click()
  await expect.poll(() => cards.count()).toBeLessThan(14)
  await page.getByRole('group', { name: 'Filter by category' }).getByRole('button').first().click()
  await page.getByRole('button', { name: /Sort and price/ }).click(); await page.locator('#sort').selectOption('price-asc')
  await expect.poll(async () => { const p = (await page.locator('.fl-card .price').allTextContents()).map((s) => +s.replace(/\D/g, '')); return p.every((x, i) => !i || p[i - 1] <= x) }).toBe(true)
  await page.locator('#price').fill('100'); await expect.poll(async () => (await page.locator('.fl-card .price').allTextContents()).every((s) => +s.replace(/\D/g, '') <= 100)).toBe(true)
})
test('search window: find a flavour and open it', async ({ page }) => {
  await page.goto('/'); if (isPhone(page)) await page.getByRole('button', { name: 'Open menu' }).click()
  await page.getByRole('button', { name: 'Search' }).locator('visible=true').first().click()
  await page.getByRole('combobox').fill('mint'); await page.getByRole('option').first().click(); await expect(page).toHaveURL(/\/menu\/mint-chip/)
})
test('flavour page: size and toppings change the price, add to cart', async ({ page }) => {
  await page.goto('/menu/mint-chip'); const price = page.getByTestId('live-price'); const before = await price.textContent()
  await page.locator('.opt', { hasText: 'Large' }).click(); await expect(price).not.toHaveText(before)
  await page.locator('.buy-row .btn').click(); await page.goto('/cart'); await expect(page.locator('h2', { hasText: 'Mint Chip' })).toBeVisible()
})
test('server down: the known menu stays, other pages offer Try again', async ({ page, watch }) => {
  watch.allow(/503/); await asCustomer(page)
  await page.route('**/api/{flavours,orders/mine*}', (r) => r.fulfill({ status: 503, body: '{}' }))
  await page.goto('/menu'); await fullMenu(page.locator('.fl-card'))
  await page.goto('/account'); const again = page.getByRole('button', { name: 'Try again' }).first(); await expect(again).toBeVisible()
  await page.unroute('**/api/{flavours,orders/mine*}'); await again.click(); await expect(page.getByRole('button', { name: 'Try again' })).toHaveCount(0)
})
test('the code advertised in the banner works', async ({ page }) => {
  await page.goto('/menu'); await fullMenu(page.locator('.fl-card')); let found; await expect.poll(async () => (found = (await page.locator('body').innerText()).match(/code\s+([A-Z]+\d+)/)), { timeout: 4000 }).toBeTruthy().catch(() => {})
  test.skip(!found, 'no offer banner today'); expect((await call('GET', `/api/coupons/${found[1]}`)).status, found[1]).toBe(200)
})
test('only customers’ reviews are shown, and no rating without one', async ({ page }) => {
  await page.route('**/api/reviews/recent', (r) => r.fulfill({ json: [] })); await page.route('**/api/flavours/mint-chip/reviews*', (r) => r.fulfill({ json: { items: [], page: 0, size: 50, total: 0 } }))
  await page.route('**/api/flavours', async (r) => { const res = await r.fetch(), json = await res.json(); json.items.forEach((f) => Object.assign(f, { rating: 0, reviews: 0 })); await r.fulfill({ json }) })
  await page.goto('/'); await expect(page.locator('.fl-card').first()).toBeVisible(); await expect(page.locator('#rev-title')).toHaveCount(0); await expect(page.locator('.rating')).toHaveCount(0)
  await page.goto('/menu/mint-chip'); await expect(page.getByText('No reviews yet')).toBeVisible(); await expect(page.locator('.review-card')).toHaveCount(0)
  await page.unroute('**/api/reviews/recent'); await page.route('**/api/reviews/recent', (r) => r.fulfill({ json: [{ id: 'a', flavourId: 'mint-chip', name: 'Meera Shah', rating: 5, text: 'A real review from a customer.', createdAt: new Date().toISOString() }] }))
  await page.goto('/'); await expect(page.locator('.quote')).toHaveCount(1); await expect(page.locator('.quote')).toContainText('Meera S.')
})
for (const width of [320, 360, 412]) test(`phone ${width} wide: nothing sticks out, the price above the bottom bar is not covered`, async ({ page }) => {
  test.skip(!isPhone(page)); await page.setViewportSize({ width, height: 700 }); await addFromMenu(page, 'Butterscotch Crunch')
  const o = (await place(order({ items: [{ flavourId: 'mint-chip', size: 'small', qty: 2 }, { flavourId: 'rose-kulfi', size: 'large', qty: 1 }] }))).json
  const outside = (w) => { const found = [...document.querySelectorAll('header *, main *, footer *, nav *')].filter((e) => { if (e.closest('svg, canvas, .visually-hidden, [aria-hidden=true]') || !e.checkVisibility({ visibilityProperty: true, opacityProperty: true })) return false; const r = e.getBoundingClientRect(); if (!r.width || (r.right <= w - 8 && r.left >= -1) || (r.right <= w + 1 && !e.matches('.btn, .rating, .cone-pick'))) return false; for (let p = e.parentElement; p; p = p.parentElement) if (/auto|scroll/.test(getComputedStyle(p).overflowX) || p.matches('.fixed-top, .bottom-nav')) return false; return r.right > w + 1 || (r.right > w - 8 && e.matches('.btn:not(.icon-btn), .rating, .cone-pick')) }); return found.map((e) => `${e.tagName}.${e.className}`).slice(0, 5) }
  for (const p of ['/', '/menu', '/menu/mango-sorbet', '/build', '/cart', '/checkout', `/track/${o.code}`, '/about', '/contact', '/login', '/signup']) {
    await page.goto(p); expect.soft(await page.evaluate(() => document.documentElement.scrollWidth), p).toBeLessThanOrEqual(width); expect.soft(await page.evaluate(outside, width), p).toEqual([])
    const bar = page.locator('.sticky-add'); if (await bar.count() && await page.locator('.bottom-nav').count()) expect.soft((await bar.boundingBox()).y + (await bar.boundingBox()).height, `${p}: bar`).toBeLessThanOrEqual((await page.locator('.bottom-nav').boundingBox()).y + 1)
  }
})
for (const [name, width, height] of [['tablet', 820, 1180], ['tablet on its side', 1180, 820], ['small laptop', 1024, 768], ['phone on its side', 844, 390]]) test(`${name}: one-line shop name, solid bar, room for the page`, async ({ page }) => {
  await page.setViewportSize({ width, height }); await addFromMenu(page, 'Vanilla Bean')
  for (const p of ['/', '/menu', '/build', '/cart', '/checkout']) {
    await page.goto(p); expect.soft(await page.evaluate(() => document.documentElement.scrollWidth), p).toBeLessThanOrEqual(width)
    expect.soft((await page.locator('.sd-brand').first().boundingBox()).height, `${p}: shop name`).toBeLessThan(50)
    const bars = await page.evaluate(() => [...document.querySelectorAll('.bottom-nav, .sticky-add')].filter((e) => e.checkVisibility()).map((e) => ({ h: e.offsetHeight, solid: /^rgb\(/.test(getComputedStyle(e).backgroundColor) })))
    expect.soft(bars.every((b) => b.solid), `${p}: solid`).toBe(true); expect.soft(bars.reduce((n, b) => n + b.h, 0), `${p}: height of the bars`).toBeLessThan(height * 0.2)
  }
  const links = await page.locator('header a, header button, .sd-nav a, .sd-nav button').evaluateAll((all) => all.filter((e) => e.checkVisibility()).map((e) => e.getBoundingClientRect()).map((r) => [r.left, r.right])); expect(links.every(([l, r]) => l >= 0 && r <= width)).toBe(true)
})
test('fonts come with the app: nothing is asked from another site, English and Hindi', async ({ page }) => {
  const outside = []; page.on('request', (r) => { if (/^https?:/.test(r.url()) && new URL(r.url()).origin !== new URL(process.env.E2E_URL).origin) outside.push(r.url()) })
  const loaded = () => page.evaluate(async () => { await document.fonts.ready; return [...document.fonts].filter((f) => f.status === 'loaded').map((f) => `${f.family.replaceAll('"', '')} ${f.weight} ${f.unicodeRange.startsWith('U+900') ? 'hindi' : 'latin'}`) })
  await page.goto('/menu'); await expect(h1(page)).toBeVisible(); await expect.poll(loaded).toEqual(expect.arrayContaining(['Poppins 400 latin', 'Poppins 600 latin', 'Playpen Sans Deva 700 latin']))
  await page.evaluate(() => localStorage.setItem('scoopy-delight:lang', 'hi')); await page.reload(); await expect.poll(loaded).toEqual(expect.arrayContaining(['Poppins 400 hindi', 'Playpen Sans Deva 700 hindi']))
  expect(outside).toEqual([])
})
test.describe('offline', () => {
  test.use({ serviceWorkers: 'allow' })
  test('the menu still opens without internet', async ({ page, context, watch }) => {
    watch.allow(/.*/)
    await page.goto('/menu'); await fullMenu(page.locator('.fl-card'))
    await page.evaluate(() => navigator.serviceWorker.ready); await page.reload(); await fullMenu(page.locator('.fl-card')); await page.waitForLoadState('networkidle')
    await context.setOffline(true); await page.reload(); await fullMenu(page.locator('.fl-card'))
  })
})

// ---------- cart and orders ----------
test('cart: empty, add, change, remove, coupon, still there after a reload', async ({ page, watch }) => {
  watch.allow(/HTTP 4\d\d GET .*\/coupons\/NOPE/)
  await page.goto('/cart'); await expect(page.locator('main, #main').getByRole('link', { name: /menu/i }).first()).toBeVisible()
  await addFromMenu(page, 'Mint Chip', 'Vanilla Bean'); await page.goto('/cart')
  await page.getByRole('button', { name: /Increase Mint Chip/i }).first().click()
  const saved = () => page.evaluate(() => JSON.parse(localStorage.getItem('scoopy-delight:cart:v1')).items.map((i) => i.qty))
  await expect.poll(saved).toEqual([2, 1])
  await page.locator('#coupon').fill('NOPE'); await page.getByRole('button', { name: 'Apply' }).click(); await expect(page.locator('#coupon-msg')).toHaveClass(/invalid-msg/)
  await page.locator('#coupon').fill('scoop10'); await page.getByRole('button', { name: 'Apply' }).click(); await expect(page.locator('.bg-success-subtle')).toContainText('SCOOP10')
  await page.reload(); await expect(page.locator('.bg-success-subtle')).toContainText('SCOOP10')
  await page.getByRole('button', { name: /Remove Vanilla Bean/ }).first().click(); await expect.poll(saved).toEqual([2])
})
test('guest: checkout errors, order, track by number', async ({ page }) => {
  await addFromMenu(page, 'Mint Chip'); await page.goto('/checkout')
  await payButton(page).click(); await expect(page.locator('#name')).toBeFocused(); expect(await page.locator('.is-invalid').count()).toBe(4)
  await fillDelivery(page); await payButton(page).click(); const id = await placed(page)
  expect((await call('GET', `/api/orders/${id}`)).json).toMatchObject({ status: 'PLACED', items: [{ name: 'Mint Chip', qty: 1 }] })
  await page.goto('/cart'); expect(await page.evaluate(() => JSON.parse(localStorage.getItem('scoopy-delight:cart:v1')).items)).toEqual([])
  await page.goto('/track'); await page.locator('#order-id').fill(id.toLowerCase()); await page.getByRole('button', { name: 'Track order' }).click()
  await expect(page).toHaveURL(new RegExp(`/track/${id}`, 'i')); await expect(page.getByText(id).first()).toBeVisible()
})
test('tracking: unknown number, live status changes', async ({ page, watch }) => {
  watch.allow(/HTTP 404 GET .*\/orders\/SDNOTHERE/)
  await page.goto('/track/SDNOTHERE'); await expect(page.getByRole('alert')).toContainText('SDNOTHERE')
  const o = (await place(order())).json; await page.goto(`/track/${o.code}`); const first = await page.locator('h1').textContent()
  await setStatus(o.code, 'PREPARING'); await expect(page.locator('h1')).not.toHaveText(first, { timeout: 10000 })
  await setStatus(o.code, 'CANCELLED'); await expect(page.getByText('This order was cancelled by the shop')).toBeVisible({ timeout: 10000 })
})
test('customer: saved address, delivery time, points, then order again', async ({ page }) => {
  const c = await asCustomer(page)
  const old = (await place(order({ items: [{ flavourId: 'mint-chip', size: 'large', qty: 2 }] }), { token: c.token })).json; await setStatus(old.code, 'DELIVERED')
  await page.goto('/account'); await expect(page.getByText('37', { exact: false }).first()).toBeVisible()
  await page.getByRole('button', { name: 'Add an address' }).click(); await page.locator('#label').fill('Home'); await fillDelivery(page); await page.getByRole('button', { name: 'Save address' }).click()
  await expect(page.getByRole('button', { name: 'Edit Home' })).toBeVisible()
  await page.getByRole('button', { name: 'Order again' }).click(); await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('scoopy-delight:cart:v1')).items.length)).toBe(1)
  await page.goto('/checkout'); await expect(page.locator('[name=saved-address]').first()).toBeChecked()
  await expect(page.locator('[name=when]').last()).toBeEnabled(); await page.locator('label', { hasText: 'Pick a time' }).click(); await expect(page.locator('[name=when]').last()).toBeChecked(); await payButton(page).click(); await expect(page.locator('#slot-err')).toBeVisible()
  await page.locator('.slot:has(input:enabled)').first().click(); await page.getByLabel(/Use 37 scoop points/).check(); await payButton(page).click()
  const o = (await call('GET', `/api/orders/${await placed(page)}`, { token: c.token })).json
  expect(o).toMatchObject({ pointsUsed: 37, subtotal: 378, delivery: 49, total: 390, address: '12 Rose Lane, Indiranagar' }); expect(o.slotStart).toBeTruthy()
})
test('addresses: edit, delete, undo; saved on the server', async ({ page }) => {
  const c = await asCustomer(page), labels = async () => (await call('GET', '/api/me/addresses', { token: c.token })).json.map((a) => a.label)
  await page.goto('/account'); await page.getByRole('button', { name: 'Add an address' }).click()
  await page.getByRole('button', { name: 'Save address' }).click(); await expect(page.locator('.is-invalid').first()).toBeVisible()
  await page.locator('#label').fill('Home'); await fillDelivery(page); await page.getByRole('button', { name: 'Save address' }).click()
  await page.getByRole('button', { name: 'Edit Home' }).click(); await page.locator('#label').fill('Flat'); await page.getByRole('button', { name: 'Save address' }).click()
  await expect(page.getByRole('button', { name: 'Delete Flat' })).toBeVisible(); expect(await labels()).toEqual(['Flat'])
  await page.getByRole('button', { name: 'Delete Flat' }).click(); await expect.poll(labels).toEqual([]); await page.getByRole('button', { name: 'Undo' }).click(); await expect.poll(labels).toEqual(['Flat'])
  await page.reload(); await expect(page.getByRole('button', { name: 'Edit Flat' })).toBeVisible()
})
test('sundae builder: build, price, order', async ({ page }) => {
  await page.goto('/build'); const price = page.getByTestId('live-price'); const before = await price.textContent()
  await page.locator('.flav-chip:has([name^=scoop])').nth(1).click(); await page.locator('.flav-chip').filter({ has: page.locator('input[type=checkbox]') }).first().click(); await expect(price).not.toHaveText(before)
  const shown = +(await price.textContent()).replace(/\D/g, ''); await page.locator('.buy-row .btn, .btn-lg').filter({ hasText: 'Add to Cart' }).first().click(); await expect(page.getByText('Added!')).toBeVisible()
  await page.goto('/checkout'); await fillDelivery(page); await payButton(page).click()
  expect((await call('GET', `/api/orders/${await placed(page)}`)).json.subtotal).toBe(shown)
})
/** Only this browser sees these flavours as sold out, so other tests are not disturbed. */
const soldOut = (page, ids) => page.route('**/api/flavours', async (r) => {
  try { const res = await r.fetch(), json = await res.json(); json.items.forEach((f) => { if (ids().includes(f.id)) f.soldOut = true }); await r.fulfill({ response: res, json }) }
  catch (e) { if (!/disposed/.test(e.message)) throw e } // the page moved on before the answer came: nobody waits for it
})
test('builder: sold-out flavours cannot be chosen, and the start flavours are in stock', async ({ page }) => {
  await soldOut(page, () => ['vanilla-bean', 'mint-chip']); await page.goto('/build')
  const chip = page.locator('.flav-chip', { hasText: 'Mint Chip' }); await expect(chip).toContainText('Sold out'); await expect(chip.locator('input')).toBeDisabled()
  await expect(page.locator('.scoop-tabs')).not.toContainText('Vanilla Bean'); await expect(page.locator('.sold-note')).toHaveCount(0)
  await page.locator('.buy-row .btn-scoop').click(); await page.goto('/checkout'); await fillDelivery(page); await payButton(page).click(); await placed(page)
})
test('builder: a chosen flavour that sells out is not changed in secret', async ({ page }) => {
  let gone = []; await soldOut(page, () => gone); await page.goto('/build?scoops=mint-chip,rose-kulfi'); const add = page.locator('.buy-row .btn-scoop'); await expect(add).toBeEnabled()
  gone = ['rose-kulfi']; await page.evaluate(() => window.dispatchEvent(new Event('focus')))
  await expect(page.locator('.sold-note')).toContainText('Rose Kulfi is sold out right now. Please choose another flavour for scoop 2.'); await expect(add).toBeDisabled(); await expect(page.locator('.scoop-tabs')).toContainText('Rose Kulfi')
  const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze(); expect(violations.map((v) => v.id)).toEqual([])
  await page.getByRole('button', { name: 'Go to scoop 2' }).click(); await page.locator('.flav-chip', { hasText: 'Mango Sorbet' }).click(); await expect(page.locator('.sold-note')).toHaveCount(0); await expect(add).toBeEnabled()
})
test('cart: says what has sold out, stops the checkout, and lets the customer change the sundae', async ({ page }) => {
  let gone = []; await soldOut(page, () => gone); const look = () => page.evaluate(() => window.dispatchEvent(new Event('focus')))
  const axe = async () => expect((await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze()).violations.map((v) => v.id)).toEqual([])
  await addFromMenu(page, 'Vanilla Bean'); await page.goto('/build?scoops=mint-chip,rose-kulfi&vessel=cup&toppings=nuts&qty=2'); await page.locator('.buy-row .btn-scoop').click()
  await page.goto('/checkout'); await expect(payButton(page)).toBeEnabled(); await expect(page.locator('.stock-note')).toHaveCount(0)
  gone = ['rose-kulfi']; await look(); await expect(payButton(page)).toBeDisabled(); await expect(page.locator('.stock-note')).toHaveText(/Rose Kulfi is sold out right now\./); await axe()
  await page.locator('.form-problem').getByRole('link', { name: 'View full cart' }).click()
  const go = page.getByRole('button', { name: 'Proceed to Checkout' }); await expect(go).toBeDisabled(); await expect(page.locator('.stock-note')).toHaveCount(1); await expect(page.getByText('Some of your items are not available.')).toBeVisible(); await axe()
  await page.getByRole('link', { name: 'Change this sundae' }).click(); await expect(page.locator('.sold-note')).toContainText('Rose Kulfi')
  await page.locator('.scoop-tabs button').nth(1).click(); await page.locator('.flav-chip', { hasText: 'Mango Sorbet' }).click(); await page.locator('.buy-row').getByRole('button', { name: 'Save changes' }).click()
  await expect(page).toHaveURL(/\/cart$/); await expect(page.locator('.line-list > li')).toHaveCount(2); await expect(page.getByText('Medium · Paper cup · Mint Chip + Mango Sorbet · Crushed Nuts')).toBeVisible(); await expect(page.locator('.stock-note')).toHaveCount(0); await expect(go).toBeEnabled()
  gone = ['vanilla-bean']; await look(); await expect(go).toBeDisabled(); await page.getByRole('button', { name: /^Remove Vanilla Bean/ }).click(); await expect(go).toBeEnabled()
})
test('cart: not enough left is counted over all lines; side cart too', async ({ page }) => {
  await page.route('**/api/flavours', async (r) => { const res = await r.fetch(), json = await res.json(); json.items.find((f) => f.id === 'mint-chip').stock = 2; await r.fulfill({ response: res, json }) })
  await addFromMenu(page, 'Mint Chip'); await page.goto('/build?scoops=mint-chip,mint-chip'); await page.locator('.buy-row .btn-scoop').click()
  await page.getByRole('button', { name: 'View cart' }).last().click(); const side = page.locator('.cart-drawer')
  await expect(side.locator('.stock-note')).toHaveCount(2); await expect(side.locator('.stock-note').first()).toContainText('Only 2 Mint Chip left, but your cart needs 3.'); await expect(side.getByRole('button', { name: 'Checkout' })).toBeDisabled()
  await side.getByRole('button', { name: 'Remove Mint Chip (Small)' }).click(); await expect(side.locator('.stock-note')).toHaveCount(0); await expect(side.getByRole('link', { name: 'Checkout' })).toBeVisible()
})
test('checkout: when the answer got lost, the same order can be sent again even if it took the last scoops', async ({ page, watch }) => {
  watch.allow(/orders/); let gone = [], first = true; await soldOut(page, () => gone); await addFromMenu(page, 'Mint Chip'); await page.goto('/checkout'); await fillDelivery(page)
  await page.route('**/api/orders', async (r) => { if (r.request().method() !== 'POST' || !first) return r.fallback(); first = false; await r.fetch(); gone = ['mint-chip']; await r.abort() })
  await payButton(page).click(); await expect(page.getByRole('alert')).toContainText('reach the shop'); await expect(payButton(page)).toBeEnabled(); await payButton(page).click(); await placed(page)
})
test('sundae in a cup: cart, order, order page and the shop all know it', async ({ page, browser }) => {
  await page.goto('/build'); await page.locator('.buy-row .btn-scoop').click() // first the same one in a cone
  await page.locator('.flav-chip', { hasText: 'Paper cup' }).click(); await page.locator('.buy-row .btn-scoop').click()
  const what = 'Paper cup · Vanilla Bean + Strawberry Swirl'
  await page.goto('/cart'); await expect(page.getByText(what).first()).toBeVisible(); await expect(page.getByText('Waffle cone · Vanilla Bean + Strawberry Swirl').first()).toBeVisible()
  const pictures = await page.locator('main img[src^="data:image/svg"]').evaluateAll((all) => all.map((i) => [i.src, i.naturalWidth])); expect(new Set(pictures.map(([src]) => src)).size).toBe(2); expect(pictures.every(([, w]) => w > 0)).toBe(true) // a cone and a cup
  await page.reload(); await expect(page.getByText(what).first()).toBeVisible()
  await page.goto('/checkout'); await fillDelivery(page); await payButton(page).click(); const id = await placed(page)
  expect((await call('GET', `/api/orders/${id}`)).json.items.map((i) => i.vessel).sort()).toEqual(['cone', 'cup'])
  await page.goto(`/track/${id}`); await expect(page.locator('main').getByText(what)).toBeVisible()
  const staff = await (await browser.newContext({ baseURL: process.env.E2E_URL, viewport: { width: 1280, height: 800 } })).newPage(); await asAdmin(staff)
  await staff.goto('/admin?tab=orders'); await staff.locator('#oq').fill(id); await staff.getByRole('button', { name: `View details for order ${id}` }).click(); await expect(staff.getByText(what).first()).toBeVisible(); await staff.context().close()
})
test('order again brings a custom sundae back: cup, scoops, toppings, amount and price', async ({ page }) => {
  const c = await asCustomer(page), sundae = { flavourId: 'custom-sundae', vessel: 'cup', size: 'medium', qty: 2, toppings: ['nuts'], scoops: ['vanilla-bean', 'mint-chip'] }
  const o = (await place(order({ items: [sundae, { flavourId: 'rose-kulfi', size: 'small', qty: 1 }] }), { token: c.token })).json
  await page.goto('/account'); await page.getByRole('button', { name: 'Order again' }).click(); await expect(page.getByText(`Added 2 items from ${o.code} to your cart.`)).toBeVisible()
  await page.goto('/cart'); await expect(page.getByText('Medium · Paper cup · Vanilla Bean + Mint Chip · Crushed Nuts').first()).toBeVisible()
  await page.goto('/checkout'); await fillDelivery(page); await payButton(page).click()
  const again = (await call('GET', `/api/orders/${await placed(page)}`)).json; expect(again.subtotal).toBe(o.subtotal); expect(again.items).toEqual(o.items)
})
test('invoice opens the print dialog with the receipt', async ({ page }) => {
  await page.addInitScript(() => { window.print = () => { window.printed = document.title } })
  await addFromMenu(page, 'Vanilla Bean'); await page.goto('/checkout'); await fillDelivery(page); await payButton(page).click(); const id = await placed(page)
  await page.getByRole('button', { name: 'Download invoice' }).click(); expect(await page.evaluate(() => window.printed)).toBe(`Scoopy-Delight-Invoice-${id}`)
})

// ---------- favourites, reviews, notifications ----------
test('favourites: saved, still there after a reload, removed', async ({ page }) => {
  const c = await asCustomer(page), mine = async () => (await call('GET', '/api/me/favourites', { token: c.token })).json
  await page.goto('/wishlist'); await expect(page.locator('.fl-card')).toHaveCount(0)
  await page.goto('/menu'); await page.getByRole('button', { name: 'Favourite: Mint Chip' }).click(); await expect.poll(mine).toEqual(['mint-chip'])
  await page.goto('/wishlist'); await page.reload(); await expect(page.locator('.fl-card')).toHaveCount(1)
  await page.getByRole('button', { name: 'Favourite: Mint Chip' }).click(); await expect.poll(mine).toEqual([])
})
test('reviews: write one, see it after a reload, delete it', async ({ page }) => {
  await asCustomer(page, 'Nila Iyer'); const text = `Creamy and light, ${Date.now()}`
  await page.goto('/menu/vanilla-bean'); await page.getByRole('button', { name: 'Submit review' }).click(); await expect(page.locator('#rating-err')).toBeVisible()
  await page.locator('.star').nth(3).click(); await page.locator('#rv-text').fill(text); await page.getByRole('button', { name: 'Submit review' }).click(); await expect(page.locator('.review-card', { hasText: text })).toBeVisible()
  await page.reload(); await expect(page.getByText(text).first()).toBeVisible(); expect((await call('GET', '/api/flavours/vanilla-bean/reviews')).text).toContain(text)
  await page.getByRole('button', { name: /Delete your review/ }).click(); await expect(page.getByText(text)).toHaveCount(0); expect((await call('GET', '/api/flavours/vanilla-bean/reviews')).text).not.toContain(text)
})
test('reviews: a tap on a star counts, also when the phone is busy and draws late', async ({ page }) => {
  await asCustomer(page, 'Nila Iyer'); await page.goto('/menu/mint-chip'); await expect(page.locator('.star')).toHaveCount(5)
  await page.evaluate(() => { const send = MessagePort.prototype.postMessage; MessagePort.prototype.postMessage = function (...a) { setTimeout(() => send.apply(this, a), 150) } }) // React draws 150 ms late: in the middle of the tap
  await page.locator('.star').nth(3).click({ delay: 500 }); await expect(page.locator('.star input').nth(3)).toBeChecked()
})
test('after delivery: rate the order; the bell shows the news', async ({ page }) => {
  const c = await asCustomer(page); const o = (await place(order(), { token: c.token })).json; await setStatus(o.code, 'DELIVERED')
  await page.goto(`/track/${o.code}`); await page.locator('.star').nth(4).click(); await page.locator('textarea').first().fill('Very fresh mint, thank you!'); await page.getByRole('button', { name: 'Submit review' }).first().click(); await expect(page.getByText('Thanks for reviewing').first()).toBeVisible()
  if (isPhone(page)) await page.getByRole('button', { name: 'Open menu' }).click()
  await page.getByRole('button', { name: /^Notifications/ }).locator('visible=true').first().click(); const panel = page.locator('.notif-panel'); await expect(panel.getByRole('link')).toHaveCount(2)
  for (const link of await panel.getByRole('link').all()) await link.click({ trial: true }) // really reachable, not behind something
  await panel.getByRole('button', { name: 'Clear all' }).click(); await expect.poll(async () => (await call('GET', '/api/me/notifications', { token: c.token })).json.length).toBe(0)
})
test('contact form: errors, then thanks, and the admin gets the message', async ({ page, browser }) => {
  const text = `Do you cater for birthdays? ${code()}`
  await page.goto('/contact'); await page.getByRole('button', { name: 'Send message' }).click(); await expect(page.getByRole('alert').first()).toBeVisible()
  await page.locator('#name').fill('Asha Rao'); await page.locator('#email').fill(email()); await page.locator('#message').fill(text); await page.getByRole('button', { name: 'Send message' }).click(); await expect(page.getByText('Thanks! We got your message')).toBeVisible(); await expect(page.locator('#message')).toHaveValue('')
  const staff = await (await browser.newContext()).newPage(); await asAdmin(staff); await staff.goto('/admin?tab=messages')
  const row = staff.locator('li.panel', { hasText: text }); await expect(row).toBeVisible(); await expect(row.getByRole('link', { name: /^Reply/ })).toHaveAttribute('href', /^mailto:/)
  await row.getByRole('button', { name: 'Mark as done' }).click(); await expect(row.getByRole('button', { name: 'Open again' })).toBeVisible()
  staff.once('dialog', (d) => d.accept()); await row.getByRole('button', { name: /^Delete/ }).click(); await expect(row).toHaveCount(0); await staff.context().close()
})

const area = (page, pins) => page.route('**/api/shop', async (r) => { const res = await r.fetch(); await r.fulfill({ response: res, json: { ...(await res.json()), delivery: { pins } } }) }) // only for this browser
test('checkout says at once when a PIN code is outside the delivery area', async ({ page }) => {
  await area(page, ['560038']); const c = await asCustomer(page); await call('POST', '/api/me/addresses', { token: c.token, body: address({ pin: '110001' }) })
  await addFromMenu(page, 'Vanilla Bean'); await page.goto('/checkout'); const no = page.getByText('Sorry, we do not deliver to PIN code 110001.')
  await expect(no).toBeVisible(); await payButton(page).click(); await expect(page.locator('[name="saved-address"]').first()).toBeFocused()
  await page.locator('[name="saved-address"]').last().check(); await fillDelivery(page); await expect(no).toHaveCount(0); await page.locator('#pin').fill('110001'); await expect(no).toBeVisible()
  await payButton(page).click(); await expect(page.locator('#pin')).toBeFocused(); await page.locator('#pin').fill('560038'); await expect(no).toHaveCount(0); await payButton(page).click(); await placed(page)
})
test('a guest cancels an order; a friend with the link cannot', async ({ page, browser }) => {
  await addFromMenu(page, 'Vanilla Bean'); await page.goto('/checkout'); await fillDelivery(page); await payButton(page).click(); const id = await placed(page)
  const friend = await (await browser.newContext({ baseURL: process.env.E2E_URL, viewport: page.viewportSize() })).newPage(); await friend.goto(`/track/${id}`); await expect(friend.locator('.track-steps')).toBeVisible(); await expect(friend.getByRole('button', { name: 'Cancel order' })).toHaveCount(0)
  await page.goto(`/track/${id}`); await page.getByRole('button', { name: 'Cancel order' }).click(); const keep = page.getByRole('button', { name: 'Keep my order' }); await expect(keep).toBeFocused(); await keep.click(); await expect(page.getByRole('button', { name: 'Cancel order' })).toBeFocused()
  await page.getByRole('button', { name: 'Cancel order' }).click(); await page.getByRole('button', { name: 'Yes, cancel it' }).click(); await expect(page.getByText('You cancelled this order.')).toBeVisible()
  await friend.reload(); await expect(friend.getByText('The person who ordered cancelled this order.')).toBeVisible(); await friend.context().close()
  await page.waitForTimeout(500); await expect(page.getByText('cancelled by the shop')).toHaveCount(0)
})
test('a signed-in customer cancels; too late once the shop has started', async ({ page, watch, browser }) => {
  watch.allow(/HTTP 409 POST .*\/cancel/)
  const c = await asCustomer(page), one = (await place(order(), { token: c.token })).json.code, two = (await place(order(), { token: c.token })).json.code
  await page.goto(`/track/${one}`); await page.getByRole('button', { name: 'Cancel order' }).click(); await page.getByRole('button', { name: 'Yes, cancel it' }).click(); await expect(page.getByText('You cancelled this order.')).toBeVisible()
  await page.goto(`/track/${two}`); await page.getByRole('button', { name: 'Cancel order' }).click(); const token = await adminToken(); await page.route(`**/api/orders/${two}`, (r) => r.abort()) // the page has not heard yet
  await call('PATCH', '/api/admin/orders/status', { token, body: { codes: [two], status: 'PREPARING' } }); await page.unroute(`**/api/orders/${two}`)
  const yes = page.getByRole('button', { name: 'Yes, cancel it' }); if (await yes.isVisible()) await yes.click({ timeout: 2000 }).catch(() => {})
  await expect(page.locator('h1')).toHaveText('Scooping'); await expect(page.getByRole('button', { name: 'Cancel order' })).toHaveCount(0)
  const staff = await (await browser.newContext({ baseURL: process.env.E2E_URL })).newPage(); await asAdmin(staff); await staff.goto(`/admin?tab=orders&q=${one}`); await expect(staff.getByText('by the customer')).toBeVisible(); await staff.context().close()
})

// ---------- shop staff ----------
test('admin: shop details reach the contact page and the footer', async ({ page, browser }) => { // only contact details: other tests use the prices and the hours
  const token = await asAdmin(page), old = (await call('GET', '/api/shop')).json, address = `${code()} Rose Lane`
  try {
    await page.goto('/admin?tab=shop'); await page.locator('#phone').fill('call me'); await page.getByRole('button', { name: 'Save shop details' }).click(); await expect(page.locator('#phone-err')).toBeVisible(); await expect(page.locator('#phone')).toBeFocused()
    await page.locator('#address').fill(address); await page.locator('#phone').fill('+91 80 1234 5678'); await page.locator('#instagram').fill('instagram.com/scoopy-test')
    await page.getByRole('button', { name: 'Save shop details' }).click(); await expect(page.getByText('Shop details saved.')).toBeVisible(); await expect(page.locator('#instagram')).toHaveValue('https://instagram.com/scoopy-test')
    await page.reload(); await expect(page.locator('#address')).toHaveValue(address)
    const guest = await (await browser.newContext()).newPage(); await guest.goto('/contact'); await expect(guest.getByText(address)).toBeVisible()
    await expect(guest.getByRole('link', { name: '+91 80 1234 5678' })).toHaveAttribute('href', 'tel:+918012345678'); await expect(guest.getByRole('link', { name: 'Instagram' })).toHaveAttribute('href', 'https://instagram.com/scoopy-test'); await guest.context().close()
    await page.getByRole('checkbox', { name: 'Closed' }).first().check(); await expect(page.getByLabel('Monday – Friday: opens at')).toHaveCount(0)
    await page.getByRole('checkbox', { name: 'Closed' }).first().uncheck(); await page.getByLabel('Monday – Friday: opens at').fill('11:00'); await page.getByLabel('Monday – Friday: closes at').fill('09:00'); await page.getByRole('button', { name: 'Save shop details' }).click(); await expect(page.locator('#weekday-err')).toBeVisible()
  } finally { await call('PUT', '/api/admin/shop', { token, body: old }) }
})
test('admin: price, stock and sold out reach the customer', async ({ page, browser }, info) => {
  const [id, name] = { mobile: ['rose-kulfi', 'Rose Kulfi'], iphone: ['coconut-cloud', 'Coconut Cloud'] }[info.project.name] ?? ['kesar-pista-kulfi', 'Kesar Pista Kulfi'] // one each: the projects run side by side
  const token = await asAdmin(page), old = await flavour(id)
  try {
    await page.goto(`/admin?tab=menu&q=${encodeURIComponent(name)}`); const price = page.getByLabel(`Price for ${name}`), stock = page.getByLabel(`Stock for ${name}`)
    await price.fill('151'); await price.press('Enter'); await stock.fill('4'); await stock.press('Enter')
    await expect.poll(() => flavour(id)).toMatchObject({ price: 151, stock: 4 })
    await page.reload(); await expect(price).toHaveValue('151')
    await page.locator(`#av-${id}`).click(); await expect.poll(async () => (await flavour(id)).soldOut).toBe(true)
    const guest = await (await browser.newContext({ baseURL: process.env.E2E_URL, viewport: page.viewportSize() })).newPage()
    await guest.goto('/menu'); const card = guest.locator('.fl-card', { hasText: name }); await expect(card.locator('.price')).toContainText('151'); await expect(card.getByRole('button', { name: /Sold out/ })).toBeDisabled(); await guest.context().close()
  } finally { await call('PATCH', `/api/admin/flavours/${id}`, { token, body: { price: old.price, stock: old.stock, soldOut: old.soldOut } }) }
})
test('admin: find an order, change its status, export', async ({ page }) => {
  await asAdmin(page); const name = `Find${Date.now()}`, o = (await place(order({ customerName: name }))).json
  await page.goto('/admin?tab=orders'); await page.locator('#oq').fill('nobody-like-this'); await expect(page.getByRole('button', { name: /^View details for order/ })).toHaveCount(0)
  await page.locator('#oq').fill(name); const row = page.getByRole('button', { name: `View details for order ${o.code}` }); await expect(row).toBeVisible(); await expect(page.getByRole('button', { name: /^View details for order/ })).toHaveCount(1)
  const [file] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Export CSV' }).click()]); expect(fs.readFileSync(await file.path(), 'utf8')).toContain(name)
  await row.click(); await page.locator('#od-status').click(); await page.getByRole('option', { name: 'Delivered' }).click()
  await expect.poll(async () => (await call('GET', `/api/orders/${o.code}`)).json.status).toBe('DELIVERED')
  await page.goto('/admin?tab=activity'); await expect(page.getByText(o.code).first()).toBeVisible()
})
test('admin: a coupon for one category, and what the customer sees', async ({ page, browser }) => {
  await asAdmin(page); const c = code(); await page.goto('/admin?tab=coupons'); await page.getByRole('button', { name: 'New coupon' }).click()
  await page.locator('#code').fill(c); await page.locator('#works-on').click(); await page.getByRole('option', { name: 'Some categories' }).click()
  await page.getByRole('button', { name: 'Save coupon' }).click(); await expect(page.getByText('Choose at least one category.')).toBeVisible()
  await page.getByRole('checkbox', { name: 'Kulfi' }).check(); await page.getByRole('button', { name: 'Save coupon' }).click(); await expect(page.getByRole('row', { name: new RegExp(c) })).toContainText('on Kulfi')
  const guest = await (await browser.newContext({ baseURL: process.env.E2E_URL, viewport: page.viewportSize() })).newPage(); await addFromMenu(guest, 'Vanilla Bean'); await guest.goto('/cart')
  await guest.locator('#coupon').fill(c); await guest.getByRole('button', { name: 'Apply' }).click(); await expect(guest.getByText('Works on: Kulfi')).toBeVisible(); await expect(guest.locator('#coupon-msg')).toHaveText('This coupon does not work for the items in your cart.')
  await addFromMenu(guest, 'Rose Kulfi').catch(() => {}); await guest.goto('/cart'); await expect(guest.getByText('-₹13')).toBeVisible(); await expect(guest.locator('#coupon-msg')).toHaveText('')
  await guest.goto('/checkout'); await fillDelivery(guest); await payButton(guest).click(); const id = await placed(guest); expect((await call('GET', `/api/orders/${id}`)).json.discount).toBe(13); await guest.context().close()
  await page.getByRole('button', { name: `Edit ${c}` }).click(); await expect(page.getByRole('checkbox', { name: 'Kulfi' })).toBeChecked()
})
test('admin: delivery area and order emails', async ({ page }) => { // the area holds every PIN code the other tests use
  const token = await asAdmin(page), old = (await call('GET', '/api/shop')).json; await page.goto('/admin?tab=shop')
  try {
    await page.locator('#pins').fill('560 038'); await page.getByRole('button', { name: 'Save shop details' }).click(); await expect(page.locator('#pins-err')).toContainText('560'); await expect(page.locator('#pins')).toBeFocused()
    await page.locator('#pins').fill('560038\n560001 560038'); await expect(page.locator('#pins-hint')).toHaveText('2 PIN codes'); await page.getByRole('button', { name: 'Save shop details' }).click(); await expect(page.locator('#pins')).toHaveValue('560038, 560001')
    expect((await place(order({ pin: '110001' }))).json.detail).toBe('Sorry, we do not deliver to PIN code 110001.')
    await page.locator('#alertEmail').fill('nobody'); await page.getByRole('button', { name: 'Save email' }).click(); await expect(page.locator('#alertEmail-err')).toBeVisible()
    await page.locator('#alertEmail').fill('shop@example.com'); await page.getByRole('button', { name: 'Save email' }).click(); await expect(page.getByText('New orders are sent to shop@example.com.')).toBeVisible()
    await page.reload(); await expect(page.locator('#alertEmail')).toHaveValue('shop@example.com')
  } finally { await call('PUT', '/api/admin/shop', { token, body: old }); await call('PUT', '/api/admin/order-alert', { token, body: { email: '' } }) }
})
test('admin: make a coupon, use it, switch it off', async ({ page }) => {
  await asAdmin(page); const c = code(); await page.goto('/admin?tab=coupons'); await page.getByRole('button', { name: 'New coupon' }).click()
  await page.getByRole('button', { name: 'Save coupon' }).click(); await expect(page.locator('.is-invalid').first()).toBeVisible()
  await page.locator('#code').fill(c.toLowerCase()); await page.locator('#percent').fill('25'); await page.getByRole('button', { name: 'Save coupon' }).click(); await expect(page.getByRole('button', { name: `Edit ${c}` })).toBeVisible()
  expect((await place(order({ coupon: c }))).json.discount).toBe(27)
  await page.reload(); await page.getByRole('row', { name: new RegExp(c) }).getByRole('switch').click(); await expect.poll(async () => (await call('GET', `/api/coupons/${c}`)).status).toBe(400)
})
test('admin: the text of a coupon is saved, shown to customers and can be cleared', async ({ page, browser }) => {
  const token = await asAdmin(page), c = code(); await page.goto('/admin?tab=coupons'); await page.getByRole('button', { name: 'New coupon' }).click()
  await page.locator('#code').fill(c); await page.locator('#percent').fill('10'); await page.locator('#title').fill('Diwali offer'); await page.locator('#description').fill('10% off all kulfi'); await page.getByRole('button', { name: 'Save coupon' }).click()
  await page.locator('#kq').fill(c); const row = page.getByRole('row', { name: new RegExp(c) }); await expect(row).toContainText('Diwali offer'); await expect(row).toContainText('10% off all kulfi')
  const guest = await (await browser.newContext({ baseURL: process.env.E2E_URL, viewport: page.viewportSize(), serviceWorkers: 'block' })).newPage(); await addFromMenu(guest, 'Vanilla Bean'); await guest.goto('/cart')
  await guest.locator('#coupon').fill(c); await guest.getByRole('button', { name: 'Apply' }).click(); const added = guest.locator('.bg-success-subtle'); await expect(added).toContainText('Diwali offer'); await expect(added).toContainText('10% off all kulfi'); await guest.context().close()
  expect((await place(order({ coupon: c }))).json.discount).toBe(11) // the same as without text
  await page.getByRole('button', { name: `Edit ${c}` }).click(); await page.locator('#title').fill(''); await page.locator('#description').fill(''); await page.getByRole('button', { name: 'Save coupon' }).click()
  await expect(row).not.toContainText('Diwali offer'); expect((await call('GET', `/api/coupons/${c}`, { token })).json).toMatchObject({ title: '', description: '' })
})
/** On phones the filters are behind a button. */
const openFilters = async (page) => { const b = page.locator('.tools-toggle'); if (await b.isVisible() && await b.getAttribute('aria-expanded') === 'false') await b.click() }
test('admin: pages, rows, search and filters stay in the address', async ({ page }) => {
  await asAdmin(page); const name = `Pages${crypto.randomUUID().slice(0, 8)}`; await Promise.all(Array.from({ length: 12 }, () => place(order({ customerName: name }))))
  await page.goto('/admin?tab=orders'); await page.locator('#oq').fill(name); await expect(page.getByText('Showing 1–10 of 12')).toBeVisible()
  const rows = page.getByRole('group', { name: 'Rows' }); await rows.getByRole('button', { name: '20' }).click(); await expect(page.getByText('Showing 1–12 of 12')).toBeVisible(); await expect(page).toHaveURL(/size=20/); await rows.getByRole('button', { name: '10' }).click(); await expect(page.getByText('Showing 1–10 of 12')).toBeVisible()
  await page.getByRole('button', { name: 'Next' }).click(); await expect(page.getByText('Showing 11–12 of 12')).toBeVisible(); await expect(page.getByRole('button', { name: 'Next' })).toBeDisabled(); await expect(page).toHaveURL(/page=2/)
  await page.reload(); await expect(page.getByText('Showing 11–12 of 12')).toBeVisible(); await expect(page.locator('#oq')).toHaveValue(name)
  await page.goBack(); await expect(page.getByText('Showing 1–10 of 12')).toBeVisible()
  await openFilters(page); await page.locator('#f-status').click(); await page.getByRole('option', { name: 'Cancelled' }).click(); await expect(page.getByText('No orders match.')).toBeVisible()
  await page.getByRole('button', { name: 'Clear filters' }).click(); await expect(page.locator('#oq')).toHaveValue(''); await expect(page.getByRole('button', { name: /^View details for order/ })).toHaveCount(10); expect(page.url()).not.toMatch(/q=|status=/)
  await openFilters(page); await page.locator('#f-to').fill('2020-01-01'); await expect(page.getByText('No orders match.')).toBeVisible()
  await page.goto(`/admin?tab=orders&q=${name}&page=99`); await expect(page.getByText('Showing 11–12 of 12')).toBeVisible()
})
test('admin: the old rows stay while the next ones load', async ({ page }) => {
  await asAdmin(page); await Promise.all(Array.from({ length: 11 }, () => place(order())))
  await page.goto('/admin?tab=orders'); await expect(page.locator('.at-orders tbody tr')).toHaveCount(10)
  await page.route('**/api/admin/orders?**', async (r) => { await new Promise((ok) => setTimeout(ok, 700)); await r.continue().catch(() => {}) })
  await page.evaluate(() => { window.gone = 0; const look = () => { if (!document.querySelector('.at-orders tbody tr') || document.querySelector('main .skeleton')) window.gone += 1; requestAnimationFrame(look) }; look() })
  await page.getByRole('button', { name: 'Next' }).click(); await expect(page.locator('.list-rows')).toHaveClass(/is-stale/); await expect(page.locator('.list-rows')).not.toHaveClass(/is-stale/)
  await page.getByRole('button', { name: 'Previous' }).click(); await page.waitForTimeout(900); expect(await page.evaluate(() => window.gone)).toBe(0); await page.unrouteAll({ behavior: 'ignoreErrors' })
})
test('admin: activity by day, by type and by person', async ({ page }) => {
  const token = await asAdmin(page), c = code(); await call('POST', '/api/admin/coupons', { token, body: { code: c, rules: rules({ percent: 10 }) } }); await call('PUT', `/api/admin/coupons/${c}`, { token, body: rules({ percent: 15 }) })
  await page.goto('/admin?tab=activity'); await page.locator('#aq').fill(c); await expect(page.locator('.act-list li')).toHaveCount(2); await expect(page.getByRole('heading', { name: 'Today' })).toBeVisible()
  await expect(page.locator('.act-list li').first()).toContainText(/10%.*15%/); await expect(page.locator('.act-list li').first()).toContainText('Coupons, by')
  await openFilters(page); await page.locator('#f-kind').click(); await page.getByRole('option', { name: 'Menu' }).click(); await expect(page.getByText('No changes match.')).toBeVisible()
  await page.locator('#f-kind').click(); await page.getByRole('option', { name: 'Coupons' }).click(); await expect(page.locator('.act-list li')).toHaveCount(2)
  await page.locator('#f-actor').click(); await page.getByRole('option', { name: 'Shop Admin' }).click(); await expect(page).toHaveURL(/actor=/); await expect(page.locator('.act-list li').first()).toBeVisible()
})
test('admin: messages by open and done, customers by email', async ({ page }) => {
  const token = await asAdmin(page), who = `Msg${Date.now()}`; expect((await call('POST', '/api/contact', { token, body: { name: who, email: 'msg@example.com', message: 'Is the kulfi eggless?' } })).status).toBeLessThan(300)
  await page.goto('/admin?tab=messages'); await page.locator('#mq').fill(who); await expect(page.locator('li.panel')).toHaveCount(1); await page.getByRole('button', { name: 'Mark as done' }).click(); await expect(page.getByRole('button', { name: 'Open again' })).toBeVisible()
  await openFilters(page); await page.locator('#f-done').click(); await page.getByRole('option', { name: 'Open' }).click(); await expect(page.getByText('No messages match.')).toBeVisible()
  const c = await newCustomer(who); await page.goto('/admin?tab=customers'); await page.locator('#cq').fill(c.email); await expect(page.locator('.at-people tbody tr')).toHaveCount(1); await expect(page.locator('.at-people')).toContainText(who)
})
test('admin: the sidebar becomes icons and stays that way', async ({ page }) => {
  test.skip(page.viewportSize().width < 992, 'phones have the bottom bar'); await asAdmin(page); await place(order()); await page.goto('/admin'); const side = page.locator('.staff-side'), width = () => side.evaluate((e) => e.offsetWidth)
  const wide = await width(); await page.getByRole('button', { name: 'Collapse the sidebar' }).click(); await expect.poll(width).toBeLessThan(80); expect(wide).toBeGreaterThan(200)
  await page.reload(); await expect.poll(width).toBeLessThan(80); await expect(side.getByRole('link', { name: /^Kitchen/ }).locator('.staff-count')).toBeVisible()
  await side.getByRole('link', { name: /^Coupons/ }).hover(); await expect(page.locator('.staff-tip')).toHaveText('Coupons'); await page.mouse.move(700, 400); await expect(page.locator('.staff-tip')).toHaveCount(0)
  await page.getByRole('button', { name: 'Open the sidebar' }).focus(); await expect(page.getByRole('button', { name: 'Open the sidebar' })).toBeInViewport({ ratio: 1 }); await page.keyboard.press('Shift+Tab'); await expect(page.locator('.staff-tip')).toBeVisible(); await page.keyboard.press('Escape'); await expect(page.locator('.staff-tip')).toHaveCount(0)
  await page.getByRole('button', { name: 'Open the sidebar' }).click(); await expect.poll(width).toBe(wide)
})
test('admin: ten rows by default, and pages on the menu too', async ({ page }) => {
  await asAdmin(page); await Promise.all(Array.from({ length: 11 }, () => place(order())))
  await page.goto('/admin?tab=orders'); await expect(page.locator('.at-orders tbody tr')).toHaveCount(10)
  if (page.viewportSize().width >= 1200) expect((await page.locator('.at-orders').boundingBox()).height, 'ten orders are low enough for one screen').toBeLessThan(560)
  await page.goto('/admin?tab=menu'); await expect(page.locator('.at-menu tbody tr')).toHaveCount(10); await page.getByRole('button', { name: 'Next' }).click(); await expect(page.locator('.at-menu tbody tr').nth(3)).toBeVisible(); await expect(page).toHaveURL(/page=2/)
})
test('admin: light and dark at the top of the page', async ({ page }) => {
  await asAdmin(page); const theme = () => page.evaluate(() => document.documentElement.dataset.theme)
  for (const to of ['/admin', '/admin?tab=shop', '/kitchen']) { await page.goto(to); const before = await theme(), b = page.getByRole('button', { name: /^Switch to (light|dark) mode$/ }); await expect(b).toHaveCount(1); const box = await b.boundingBox(); expect(box.y).toBeLessThan(90); expect(box.x).toBeGreaterThan(page.viewportSize().width * 0.8); await b.click(); await expect.poll(theme).not.toBe(before) }
})
test('admin: a reload shows no shop menu, footer or festival look', async ({ page }) => {
  await asAdmin(page); await page.addInitScript(() => { window.seen = []; const look = () => { const s = document.documentElement?.dataset.season; if (document.querySelector('.footer, .sd-nav-wrap')) window.seen.push('shop'); if (s && s !== 'classic') window.seen.push(s); requestAnimationFrame(look) }; look() })
  await page.goto('/admin'); await expect(page.locator('.latest')).toBeVisible(); expect(await page.evaluate(() => window.seen)).toEqual([])
})
test('admin: overview and customers show real numbers', async ({ page }) => {
  const token = await asAdmin(page), c = await newCustomer(`Cust ${Date.now()}`); await page.goto('/admin'); const today = page.getByRole('group', { name: 'Date range' }).getByRole('button', { name: 'Today' }); await today.click(); await expect(today).toHaveAttribute('aria-pressed', 'true')
  await expect(page.getByText(/\d+ orders? in this range/)).toBeVisible(); expect((await call('GET', '/api/admin/customers', { token })).text).toContain(c.email)
  await page.goto('/admin?tab=customers'); await expect(page.getByText(c.email).first()).toBeVisible()
})
test('admin: every section opens from the menu, and the shop comes back', async ({ page }) => {
  await asAdmin(page); await page.goto('/admin'); const small = page.viewportSize().width < 992
  await expect(page.locator('.footer')).toHaveCount(0)
  for (const title of ['Menu', 'Coupons', 'Shop details', 'Themes', 'Customers', 'Activity', 'Staff logins', 'Reports', 'Orders', 'Messages', 'Kitchen', 'Overview']) {
    if (small) await page.getByRole('button', { name: /^More/ }).click()
    const nav = (small ? page.getByRole('dialog') : page).getByRole('navigation', { name: 'Admin sections' })
    await nav.getByRole('link', { name: new RegExp(`^${title}`) }).click(); await expect(h1(page)).toHaveText(title); await expect(page.getByRole('dialog')).toHaveCount(0)
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), `${title} fits`).toBeLessThanOrEqual(0)
  }
  if (small) await page.getByRole('button', { name: /^More/ }).click()
  await page.getByRole('link', { name: 'See the shop' }).click(); await expect(page).toHaveURL(/\/$/); await expect(page.locator('.footer')).toBeVisible()
})
test('admin: a theme preview is only for the admin, shows on the shop and can be stopped', async ({ page }) => {
  await asAdmin(page); await page.goto('/admin?tab=themes'); const season = () => page.evaluate(() => document.documentElement.dataset.season); await expect.poll(season).toBe('classic')
  await page.getByRole('radio', { name: 'Manual', exact: false }).first().click(); await page.getByRole('radiogroup', { name: 'Themes' }).getByRole('radio', { name: /holi/i }).click(); await expect.poll(season).toBe('holi')
  await page.getByRole('link', { name: 'See it on the shop' }).click(); await expect(page.getByText('You are previewing Holi')).toBeVisible(); expect(await season()).toBe('holi')
  await page.locator('.preview-notice').getByRole('button', { name: 'Stop preview' }).click(); await expect.poll(season).not.toBe('holi')
})
test('admin: an order on the overview opens in the list', async ({ page }) => {
  await asAdmin(page); const o = (await place(order())).json; await page.goto('/admin'); await page.locator('.latest').getByRole('link', { name: o.code }).click()
  await expect(page.locator('#oq')).toHaveValue(o.code); await expect(page.getByRole('button', { name: `View details for order ${o.code}` })).toBeVisible()
})
test('admin: shopping pages are closed for staff', async ({ page }) => { await asAdmin(page); await page.goto('/checkout'); await expect(h1(page)).toContainText('Staff accounts') })
test('admin: a theme reaches every visitor, reset brings the calendar back', async ({ page, browser }) => {
  while (true) { try { fs.mkdirSync('results/theme.lock'); break } catch { await page.waitForTimeout(500) } } // the other screen size changes the same setting
  const token = await asAdmin(page)
  try {
    await page.goto('/admin?tab=themes'); await page.getByRole('radio', { name: 'Manual', exact: false }).first().click()
    await page.getByRole('radiogroup', { name: 'Themes' }).getByRole('radio', { name: /diwali/i }).click(); await page.getByRole('button', { name: /^Apply .*to the site$/ }).last().click()
    await expect.poll(async () => (await call('GET', '/api/theme')).json).toMatchObject({ mode: 'manual', manual: 'diwali' })
    const guest = await (await browser.newContext({ baseURL: process.env.E2E_URL })).newPage(); await guest.goto('/'); await expect.poll(() => guest.evaluate(() => document.documentElement.outerHTML.slice(0, 400))).toContain('diwali'); await guest.context().close()
  } finally { await call('DELETE', '/api/admin/theme', { token }); fs.rmdirSync('results/theme.lock') }
})

// ---------- pop-ups with "Reduce animations" ----------
// They once closed only for the eye: an invisible layer stayed on top and blocked the whole page.
for (const how of ['system setting', 'footer switch']) test(`pop-ups really close with fewer animations (${how})`, async ({ page }) => {
  if (how === 'footer switch') { await page.emulateMedia({ reducedMotion: 'no-preference' }); await page.addInitScript(() => localStorage.setItem('scoopy-delight:motion', 'reduced')) }
  await page.goto('/menu'); await expect(page.locator('html')).toHaveAttribute('data-motion', 'reduced')
  const gone = async () => { await expect(page.locator('.modal, .offcanvas, .modal-backdrop, .offcanvas-backdrop')).toHaveCount(0); await page.locator('#search').click() }
  if (!isPhone(page)) { await page.locator('.fl-card').nth(1).hover(); await page.locator('.qv-btn').nth(1).click(); await page.getByRole('button', { name: 'Close quick view' }).click(); await gone() }
  await page.locator('h1').click(); await page.keyboard.press('Control+k'); await page.locator('.search-dialog .btn-close').click(); await gone()
  await page.locator('.cart-btn').click(); await page.getByRole('button', { name: 'Close cart' }).click(); await gone()
})

// ---------- flavours, closing, kitchen logins, reports ----------
test('admin: a new flavour with photo and allergies reaches the customer, can be edited and taken off', async ({ page, browser }) => {
  const token = await asAdmin(page), name = `Test ${code()}`, answer = (group, value) => page.getByRole('group', { name: group, exact: true }).getByLabel(value, { exact: true }).check(); let id
  await page.goto('/admin?tab=menu'); const photo = await page.screenshot()
  try {
    await page.getByRole('button', { name: 'New flavour' }).click(); await page.getByRole('button', { name: 'Add to the menu' }).click()
    await expect(page.getByText('Answer yes or no.')).toHaveCount(3); await expect(page.locator('#name')).toBeFocused()
    await page.locator('#name').fill(name); await page.locator('#nameHi').fill('परीक्षा'); await page.locator('#category').click(); await page.getByRole('option', { name: 'Classic' }).click()
    await page.locator('#price').fill('149'); await page.locator('#description').fill('Strong coffee cream made for a test.'); await page.locator('#descriptionHi').fill('परीक्षा का फ़्लेवर')
    await page.locator('input[type=file]').setInputFiles({ name: 'photo.png', mimeType: 'image/png', buffer: photo }); await expect(page.getByAltText('The photo you chose')).toBeVisible()
    await answer('Vegan', 'No'); await answer('Eggless', 'Yes'); await answer('Nut-free', 'No')
    await page.getByRole('button', { name: 'Add to the menu' }).click(); await expect(page.getByText(`${name} is on the menu.`)).toBeVisible()
    const made = (await call('GET', '/api/flavours')).json.items.find((f) => f.name === name); id = made.id
    expect(made).toMatchObject({ price: 149, stock: 40, vegan: false, eggless: true, nutFree: false }); expect(made.image).toMatch(/^\/api\/photos\/.+\.jpg$/)

    const shop = await (await browser.newContext()).newPage(); await shop.goto(`/menu/${id}`); await expect(h1(shop)).toHaveText(name)
    await expect.poll(() => shop.locator(`img[src*="${made.image}"]`).first().evaluate((i) => i.naturalWidth)).toBeGreaterThan(100)

    await page.goto(`/admin?tab=menu&q=${encodeURIComponent(name)}`); await page.getByRole('button', { name: `Edit ${name}` }).click(); await answer('Nut-free', 'Yes'); await page.getByRole('button', { name: 'Save flavour' }).click()
    await expect(page.getByText(`${name} is saved.`)).toBeVisible(); expect(await flavour(id)).toMatchObject({ nutFree: true, image: made.image, price: 149 })
    await page.getByRole('button', { name: `Edit ${name}` }).click(); await page.getByRole('button', { name: 'Take off the menu' }).click(); await expect(page.locator('.at-menu').getByText('Off the menu')).toBeVisible()
    await shop.goto('/menu'); await expect(shop.locator('.fl-card').first()).toBeVisible(); await expect(shop.locator('.fl-card', { hasText: name })).toHaveCount(0); await shop.context().close()
  } finally { if (id) await call('PATCH', `/api/admin/flavours/${id}`, { token, body: { hidden: true } }) }
})
/** The shop is closed only for this browser: other tests are ordering at the same time. api.spec.js closes it for real. */
const closeFor = async (page, start = null) => {
  const state = { closed: start, sent: [] }
  await page.route('**/api/shop', async (r) => { const res = await r.fetch(); await r.fulfill({ response: res, json: { ...(await res.json()), closed: state.closed } }) })
  await page.route('**/api/admin/shop/closed', async (r) => {
    const body = r.request().postDataJSON(); state.sent.push([r.request().method(), body])
    state.closed = body && { message: body.message, until: body.until && new Date(`${body.until}+05:30`).toISOString() }
    await (body ? r.fulfill({ json: state.closed }) : r.fulfill({ status: 204 }))
  })
  return state
}
test('admin: close the shop with a message and open it again', async ({ page }) => {
  await asAdmin(page); const state = await closeFor(page); await page.goto('/admin?tab=shop')
  await page.locator('#closedMessage').fill('Back tomorrow at 11'); await page.getByRole('button', { name: 'Close the shop' }).click(); await expect(page.getByText('Opens by itself on')).toBeVisible()
  expect(state.sent[0]).toEqual(['PUT', { message: 'Back tomorrow at 11', until: expect.stringMatching(/^\d{4}-\d\d-\d\dT\d\d:\d\d$/) }])
  await page.goto('/'); await expect(page.locator('.closed-notice')).toContainText('Back tomorrow at 11')
  await page.goto('/admin?tab=shop'); await page.getByRole('button', { name: 'Open the shop now' }).click(); await expect(page.getByText('Follows the opening hours')).toBeVisible(); expect(state.sent.at(-1)[0]).toBe('DELETE')
})
test('closed shop: customers see it in English and Hindi, and cannot order', async ({ page }) => {
  await closeFor(page, { message: 'Happy Diwali!', until: null }); await page.route('**/api/slots*', async (r) => { const res = await r.fetch(); await r.fulfill({ response: res, json: { ...(await res.json()), openNow: false, slots: [] } }) })
  await addFromMenu(page, 'Vanilla Bean'); await expect(page.locator('.closed-notice')).toContainText('We are closed right now.'); await expect(page.locator('.closed-notice')).toContainText('Happy Diwali!')
  await page.goto('/checkout'); await expect(page.getByText('We take no orders right now')).toBeVisible(); await expect(payButton(page)).toBeDisabled()
  await page.evaluate(() => localStorage.setItem('scoopy-delight:lang', 'hi')); await page.goto('/'); await expect(page.locator('.closed-notice')).not.toContainText('We are closed'); await expect(page.locator('.closed-notice')).toContainText(/[\u0900-\u097F]/)
})
test('kitchen login: only the kitchen opens, without names, and an order can be moved on', async ({ page }) => {
  await asKitchen(page); const o = (await place(order({ customerName: 'Secret Person' }))).json; await page.goto('/kitchen')
  const ticket = page.locator('.ticket', { hasText: o.code }); await expect(ticket).toBeVisible(); await expect(page.getByText('Secret Person')).toHaveCount(0); await expect(page.getByRole('link', { name: 'All orders' })).toHaveCount(0)
  await ticket.getByRole('button', { name: /^Start/ }).click(); await expect(ticket.getByRole('button', { name: /^Ready/ })).toBeVisible()
  for (const p of ['/admin', '/admin?tab=customers', '/menu', '/account']) { await page.goto(p); await expect(page, p).toHaveURL(/\/kitchen$/); await expect(h1(page)).toHaveText('Kitchen') }
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0)
})
test('admin: make a kitchen login, give it a new password, remove it', async ({ page }) => {
  await asAdmin(page); const mail = email(), name = `Cook ${code()}`, tryLogin = async (password) => (await auth('login', { email: mail, password })).status; await page.goto('/admin?tab=staff')
  await page.getByRole('button', { name: 'New kitchen login' }).click(); await page.locator('#name').fill(name); await page.locator('#email').fill(mail); await page.locator('#password').fill(PASSWORD); await page.getByRole('button', { name: 'Add login' }).click()
  await expect(page.getByText(`${name} can log in now.`)).toBeVisible(); expect(await tryLogin(PASSWORD)).toBe(200)
  const row = page.locator('.at-staff tr', { hasText: mail }); await expect(row).toContainText('Kitchen only')
  await row.getByRole('button', { name: /^New password/ }).click(); await page.locator('#password').fill('Another123'); await page.getByRole('button', { name: 'Save password' }).click(); await expect(page.getByText(`${name} has a new password`)).toBeVisible(); expect(await tryLogin('Another123')).toBe(200)
  page.once('dialog', (d) => d.accept()); await row.getByRole('button', { name: /^Remove/ }).click(); await expect(row).toHaveCount(0); expect(await tryLogin('Another123')).toBe(401)
})
test('admin: reports show hours, repeat customers and coupons', async ({ page }) => {
  const token = await asAdmin(page), c = code(), phone = `97${String(Date.now()).slice(-8)}`; await call('POST', '/api/admin/coupons', { token, body: { code: c, rules: rules({ percent: 10 }) } })
  await place(order({ phone, coupon: c })); await place(order({ phone })); await page.goto('/admin?tab=reports')
  for (const name of ['Best hours', 'Best days', 'What each coupon brought in', 'Customers who come back']) await expect(page.getByRole('heading', { name })).toBeVisible()
  const box = page.locator('section', { has: page.getByRole('heading', { name: 'What each coupon brought in' }) }), all = box.getByRole('button', { name: /^Show all/ }); if (await all.count()) await all.click()
  await expect(box.locator('tr', { hasText: c }).locator('td').first()).toHaveText('1'); expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0)
})
