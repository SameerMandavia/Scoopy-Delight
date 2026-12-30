import { SEASON_IDS } from '../../src/shared/data/seasons.js'
import { address, adminToken, call, order, place } from './client.js'
import { asCustomer, expect, isPhone, test } from './ui.js'

/**
 * English still on the page: visible text plus what screen readers and tooltips say.
 * Not counted: the brand, codes, e-mail, other companies' names, the "English" switch, and words written by customers.
 */
const english = (page) => page.evaluate(() => {
  const skip = 'script, style, noscript, .sd-brand, .quote blockquote, .quote strong, .review-card > p, .review-card strong, .avatar, [data-mine]'
  const shown = (e) => e.checkVisibility({ visibilityProperty: true })
  const found = []
  const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
  while (walk.nextNode()) { const e = walk.currentNode.parentElement; if (!e.closest(skip) && shown(e)) found.push(walk.currentNode.nodeValue) }
  document.querySelectorAll('[aria-label], [placeholder], [title], [alt], [data-tip], [aria-valuetext]').forEach((e) => {
    if (!e.closest(skip) && shown(e)) for (const a of ['aria-label', 'placeholder', 'title', 'alt', 'data-tip', 'aria-valuetext']) if (e.getAttribute(a)) found.push(`${a}=${e.getAttribute(a)}`.replace(/^[a-z-]+=/, ''))
  })
  found.push(document.title)
  const allowed = /Scoopy Delight|hello@scoopydelight\.example|\S+@example\.com|Instagram|Facebook|WhatsApp|X \(Twitter\)|English|EN\b|Save as PDF|\b(?:SCOOP|XMAS|RAIN)10\b|\bSD[A-Z0-9]{8}\b|\bQ[A-Z0-9]{8,}\b|Asha(?: Rao)?|12 Rose Lane, Indiranagar|\b[ap]m\b|zzzz/g
  return [...new Set(found.map((x) => x.replace(allowed, '').trim()).filter((x) => /[A-Za-z]{2}/.test(x)))]
})
const hindi = (page) => page.addInitScript(() => localStorage.setItem('scoopy-delight:lang', 'hi'))
const none = async (page, where) => { await page.waitForTimeout(400); expect.soft(await english(page), where).toEqual([]) }
const submit = (page) => page.locator('main form button[type=submit]').first().click()

test('Hindi: no English on the pages a guest opens', async ({ page }) => {
  await hindi(page)
  for (const p of ['/', '/menu', '/menu/mango-sorbet', '/build', '/cart', '/checkout', '/about', '/contact', '/wishlist', '/track', '/login', '/signup', '/forgot-password', '/reset-password', '/reset-password#x', '/nope', '/menu/nope']) { await page.goto(p); await none(page, p) }
})
for (const id of SEASON_IDS) test(`Hindi: no English in the ${id} theme, chef included`, async ({ page }) => {
  await hindi(page); await page.route('**/api/theme', (r) => r.fulfill({ json: { mode: 'manual', manual: id, fallback: 'classic', schedule: [] } }))
  for (const p of ['/', '/nope']) { await page.goto(p); await page.waitForTimeout(700); await none(page, p) } // the chef speaks after a moment
})
test('Hindi: form mistakes', async ({ page, watch }) => {
  watch.allow(/HTTP 4\d\d/); await hindi(page)
  await page.goto('/login'); await submit(page); await none(page, 'login empty')
  await page.locator('#email').fill('nobody@example.com'); await page.locator('#password').fill('Wrong1234'); await submit(page); await expect(page.locator('.invalid-msg')).toBeVisible(); await none(page, 'login wrong')
  await page.goto('/signup'); await submit(page); await none(page, 'signup empty')
  await page.goto('/contact'); await submit(page); await none(page, 'contact empty')
  await page.goto('/track'); await page.locator('#order-id').fill('SDNOTHERE1'); await submit(page); await expect(page.locator('#order-err')).toBeVisible(); expect(await page.locator('#order-err').innerText()).toMatch(/नहीं मिला/)
})
test('Hindi: search, quick view, menu, cart, coupon and a placed order', async ({ page, watch }) => {
  watch.allow(/HTTP 4\d\d .*coupons/); await hindi(page)
  await page.goto('/menu'); await page.locator('#search').fill('कुल्फी'); await expect(page.locator('.fl-card')).toHaveCount(2)
  await page.locator('#search').fill('zzzz'); await none(page, 'nothing found'); await page.locator('#search').fill('')
  await page.locator('.menu-more').click(); await none(page, 'sort and price')
  await page.locator('.fl-card .btn-scoop').first().click(); await expect(page.locator('.sd-toast')).toBeVisible(); await none(page, 'added message')
  await page.locator('.fl-card .heart-btn').first().click(); await none(page, 'favourite message')
  if (!isPhone(page)) { await page.locator('.fl-card').nth(1).hover(); await page.locator('.qv-btn').nth(1).click(); await expect(page.locator('.qv-card')).toBeVisible(); await none(page, 'quick view'); await page.locator('.qv-close').click(); await expect(page.locator('.qv-card')).toHaveCount(0) }
  await page.keyboard.press('Control+k'); await expect(page.locator('#search-list')).toBeAttached(); await page.locator('[role=combobox]').fill('आम'); await expect(page.locator('.search-row').first()).toContainText('मैंगो'); await none(page, 'search'); await page.keyboard.press('Escape'); await expect(page.locator('.search-dialog')).toHaveCount(0)
  await page.locator('.cart-btn').click(); await expect(page.locator('.cart-drawer')).toBeVisible(); await none(page, 'cart drawer')
  await page.goto('/build'); await page.locator('.flav-chip:has([type=checkbox])').first().click(); await page.locator('.buy-row .btn-scoop').click(); await expect(page.locator('main p[role=status]')).toBeVisible(); await none(page, 'sundae added')
  await page.goto('/cart'); await page.locator('.qty button').nth(1).click(); await page.locator('#coupon').fill('NOPE99'); await submit(page); await expect(page.locator('#coupon-msg')).not.toBeEmpty(); await none(page, 'cart, wrong coupon')
  await page.goto('/checkout'); await submit(page); await none(page, 'checkout empty')
  const a = address(); for (const [k, v] of [['name', a.customerName], ['phone', a.phone], ['address', a.address], ['pin', a.pin]]) await page.locator(`#${k}`).fill(v)
  await submit(page); await expect(page.locator('.receipt')).toBeVisible(); await none(page, 'order placed')
  await page.locator('a[href^="/track/"]').first().click(); await expect(page.locator('.track-steps')).toBeVisible(); await none(page, 'tracking')
  if (isPhone(page)) { await page.locator('.burger').click(); await expect(page.locator('#mobile-menu')).toBeVisible(); await none(page, 'phone menu') }
})
test('Hindi: account, saved address, points, reviews, notifications and a cancelled order', async ({ page, watch }) => {
  watch.allow(/HTTP 409/)
  const c = await asCustomer(page); const admin = await adminToken()
  await call('POST', '/api/me/addresses', { token: c.token, body: address({ label: 'घर' }) })
  const one = (await place(order({ items: [{ flavourId: 'rose-kulfi', size: 'large', qty: 2 }] }), { token: c.token })).json.code, two = (await place(order(), { token: c.token })).json.code
  const set = (code, status) => call('PATCH', '/api/admin/orders/status', { token: admin, body: { codes: [code], status } })
  for (const s of ['PREPARING', 'READY', 'OUT', 'DELIVERED']) expect((await set(one, s)).status).toBeLessThan(300)
  expect((await set(two, 'CANCELLED')).status).toBeLessThan(300)
  await hindi(page)
  await page.goto('/account'); await expect(page.locator('.points-now')).toBeVisible(); await none(page, 'account and messages')
  if (isPhone(page)) await page.locator('.burger').click()
  await page.locator('.notif > button').locator('visible=true').click(); await expect(page.locator('.notif-item').first()).toBeVisible(); await none(page, 'notifications'); await page.keyboard.press('Escape')
  await page.goto('/account'); await page.locator('section[aria-labelledby=adr-h] > .btn-scoop').click(); await submit(page); await none(page, 'new address, empty')
  await page.goto('/checkout'); await page.goto(`/track/${two}`); await expect(page.locator('p.panel')).toBeVisible(); await none(page, 'cancelled')
  await page.goto(`/track/${one}`); await submit(page); await none(page, 'rate, empty')
  await page.goto('/menu/rose-kulfi'); await page.locator('form .star').nth(4).click(); await submit(page); await none(page, 'review, too short')
  await page.locator('#rv-text').fill('बहुत बढ़िया कुल्फ़ी है'); await submit(page); await expect(page.locator('.review-card .tag', { hasText: 'आपका रिव्यू' })).toBeVisible(); await none(page, 'reviewed')
  await page.goto('/admin'); await none(page, 'not an admin')
})
test('Hindi: something in the cart has sold out', async ({ page }) => {
  await hindi(page); let gone = false
  await page.route('**/api/flavours', async (r) => { const res = await r.fetch(), json = await res.json(); if (gone) json.items.forEach((f) => { if (f.id === 'mint-chip') f.soldOut = true; if (f.id === 'rose-kulfi') f.stock = 1 }); await r.fulfill({ response: res, json }) })
  for (const q of ['scoops=mint-chip,mango-sorbet', 'scoops=rose-kulfi&qty=2']) { await page.goto(`/build?${q}`); await page.locator('.buy-row .btn-scoop').click() }
  gone = true; for (const p of ['/cart', '/checkout']) { await page.goto(p); await expect(page.locator('.stock-note')).toHaveCount(2); await none(page, p) }
  await page.goto('/cart'); await page.locator('.stock-note a').first().click(); await expect(page.locator('.sold-note')).toBeVisible(); await none(page, 'change the sundae')
})
test('Hindi: the shop cannot be reached', async ({ page, watch }) => {
  watch.allow(/request failed|HTTP 5|ERR_/); await hindi(page); await page.route('**/api/reviews/recent*', (r) => r.abort())
  await page.goto('/'); await expect(page.locator('.panel[role=alert]')).toBeVisible(); await none(page, 'home, no reviews')
  await page.context().setOffline(true); await expect(page.locator('.sd-toast')).toBeVisible(); await none(page, 'offline message')
})
test('changing the language changes the page title too', async ({ page }) => {
  await page.goto('/about'); await expect(page).toHaveTitle('About Us | Scoopy Delight')
  if (isPhone(page)) await page.getByRole('button', { name: 'Open menu' }).click()
  await page.getByRole('button', { name: /Change language/ }).first().click(); await expect(page).toHaveTitle('हमारे बारे में | Scoopy Delight')
})
