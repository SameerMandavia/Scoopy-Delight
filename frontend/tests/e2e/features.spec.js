import { AxeBuilder } from '@axe-core/playwright'
import { adminToken, call, code, newCustomer, order, place } from './client.js'
import { addFromMenu, asAdmin, asCustomer, expect, fillDelivery, payButton, placed, test } from './ui.js'

test.describe.configure({ mode: 'parallel' })
const message = async (link) => new URL(await link.getAttribute('href')).searchParams.get('text')
const wa = (page) => page.getByRole('link', { name: /Share on WhatsApp/ })
const india = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date()).split('-').map(Number)
const gift = { from: 'Asha Rao', phone: '9876500000', message: 'Happy birthday, Ravi!' }

test('share: the link in the message opens the same sundae', async ({ page }) => {
  await page.goto('/build?scoops=mint-chip,rose-kulfi&size=medium&vessel=cup&toppings=cherry')
  const text = await message(wa(page)); expect(text).toContain('Mint Chip + Rose Kulfi')
  const price = await page.getByTestId('live-price').textContent()
  await page.goto(text.match(/https?:\S+/)[0])
  await expect(page.getByLabel('Paper cup')).toBeChecked(); await expect(page.locator('.scoop-tabs')).toContainText('Mint Chip'); await expect(page.locator('.scoop-tabs')).toContainText('Rose Kulfi'); await expect(page.getByTestId('live-price')).toHaveText(price)
})

test('AR: Chrome on an iPhone gets a link for Safari, other devices get no note', async ({ page }, info) => {
  await page.addInitScript(() => Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async (x) => { if (window.refuse) throw new Error('no'); window.copied = x } } }))
  await page.goto('/build?scoops=mint-chip,rose-kulfi&vessel=cup'); await expect(wa(page)).toBeVisible(); const copy = page.getByRole('button', { name: 'Copy link for Safari' })
  if (info.project.name !== 'iphone') { await page.waitForTimeout(500); return expect(copy).toHaveCount(0) }
  await expect(page.getByText('this works only in Safari')).toBeVisible(); await copy.click(); await expect(page.getByText('Link copied. Now paste it in Safari.')).toBeVisible()
  await page.goto(await page.evaluate(() => window.copied)); await expect(page.locator('.scoop-tabs')).toContainText('Rose Kulfi'); await expect(page.locator('.flav-chip', { hasText: 'Paper cup' }).locator('input')).toBeChecked()
  await page.evaluate(() => { window.refuse = true }); await copy.click(); await expect(page.getByText('We could not copy the link.')).toBeVisible()
  await page.goto('/menu/mint-chip'); await copy.click(); expect(await page.evaluate(() => window.copied)).toMatch(/\/menu\/mint-chip$/)
  expect((await copy.boundingBox()).height).toBeGreaterThanOrEqual(44)
  const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze(); expect(violations.map((v) => v.id)).toEqual([])
})
test('gift: checkout, card, link for the friend without price or message', async ({ page, browser }) => {
  await addFromMenu(page, 'Butterscotch Crunch'); await page.goto('/checkout')
  await page.getByLabel('This is a gift for someone').check(); await fillDelivery(page); await page.locator('#name').fill('Ravi Kumar')
  await payButton(page).click(); await expect(page.locator('#giftFrom-err')).toBeVisible(); await expect(page.locator('#giftFrom')).toBeFocused()
  await page.locator('#giftFrom').fill(gift.from); await page.locator('#giftPhone').fill(gift.phone); await page.locator('#giftMessage').fill(gift.message)
  await payButton(page).click(); const id = await placed(page)
  await expect(page.locator('main')).toContainText('Thank you, Asha Rao'); await expect(page.locator('.receipt')).toContainText(gift.message); await expect(page.locator('.receipt')).toContainText('paid by the sender')
  const text = await message(wa(page)); expect(text).toContain(`/track/${id}`)
  const friend = await (await browser.newContext({ baseURL: process.env.E2E_URL, viewport: page.viewportSize() })).newPage()
  await friend.goto(text.match(/https?:\S+/)[0]); const main = friend.locator('main')
  await expect(main).toContainText('A gift from Asha'); await expect(main).not.toContainText('₹'); await expect(main).not.toContainText(gift.message); await expect(main).not.toContainText('Rao'); await friend.context().close()
})
test('gift: switching it on and off keeps the right name and address', async ({ page }) => {
  const c = await asCustomer(page); const home = { label: 'Home', customerName: 'Asha Rao', phone: '9876543210', address: '12 Rose Lane, Indiranagar', pin: '560038', isDefault: true }
  await call('POST', '/api/me/addresses', { token: c.token, body: home }); await addFromMenu(page, 'Vanilla Bean'); await page.goto('/checkout')
  const box = page.getByLabel('This is a gift for someone'), own = page.getByRole('radio', { name: /12 Rose Lane/ }); await expect(own).toBeChecked()
  await box.check(); await expect(own).not.toBeChecked(); await expect(page.locator('#name')).toHaveValue(''); await expect(page.locator('#address')).toHaveValue(''); await expect(page.locator('#giftFrom')).toHaveValue('Asha Rao')
  await box.uncheck(); await expect(own).toBeChecked(); await expect(page.locator('#giftFrom')).toHaveCount(0)
})

test('kitchen: a new order comes in, Start, Ready, Rider took it, Undo; the customer sees it', async ({ page, browser }) => {
  await asAdmin(page); await page.goto('/kitchen'); await expect(page.getByRole('heading', { name: 'Kitchen', exact: true })).toBeVisible(); await expect(page.locator('.kitchen .skeleton')).toHaveCount(0)
  await page.getByRole('button', { name: 'Turn on the sound' }).click(); await expect(page.getByRole('button', { name: 'Sound is on' })).toBeVisible()
  const id = (await place(order({ gift, items: [{ flavourId: 'custom-sundae', size: 'medium', qty: 2, scoops: ['mint-chip', 'vanilla-bean'], toppings: ['nuts'], vessel: 'cup' }] }))).json.code
  const ticket = page.locator('.ticket', { hasText: id }); await expect(ticket).toHaveClass(/is-new/, { timeout: 12000 })
  for (const x of ['2 × Custom Sundae', 'Paper cup', 'Mint Chip + Vanilla Bean', 'Crushed Nuts', gift.message]) await expect(ticket).toContainText(x)
  const status = async () => (await call('GET', `/api/orders/${id}`)).json.status
  await ticket.getByRole('button', { name: /Start/ }).click(); await expect.poll(status).toBe('PREPARING')
  await ticket.getByRole('button', { name: /Ready/ }).click(); await expect.poll(status).toBe('READY'); await expect(page.locator('section', { has: page.getByRole('heading', { name: /Ready for pickup/ }) })).toContainText(id)
  const friend = await (await browser.newContext({ baseURL: process.env.E2E_URL, viewport: page.viewportSize() })).newPage(); await friend.goto(`/track/${id}`); await expect(friend.locator('h1')).toHaveText('Ready'); await expect(friend.locator('.track-now')).toContainText('waiting for the rider'); await friend.context().close()
  await ticket.getByRole('button', { name: /Rider took it/ }).click(); await expect.poll(status).toBe('OUT'); await expect(ticket).toHaveCount(0)
  await page.getByRole('button', { name: 'Undo' }).last().click(); await expect.poll(status).toBe('READY'); await expect(ticket).toBeVisible(); await expect(ticket).not.toHaveClass(/is-new/)
  await call('PATCH', '/api/admin/orders/status', { token: await adminToken(), body: { codes: [id], status: 'DELIVERED' } })
})
test('kitchen: says when the connection is gone, and is closed for customers', async ({ page, watch }) => {
  watch.allow(/kitchen|Failed to load/)
  await asAdmin(page); await page.goto('/kitchen'); await expect(page.locator('.kitchen .skeleton')).toHaveCount(0)
  await expect(page.locator('.kitchen')).not.toContainText('No connection')
  await page.route('**/api/admin/kitchen', (r) => r.abort()); await expect(page.getByText('No connection to the shop')).toBeVisible({ timeout: 32000 })
  await page.unroute('**/api/admin/kitchen'); await expect(page.getByText('No connection to the shop')).toHaveCount(0, { timeout: 15000 })
})
test('kitchen: a customer is refused', async ({ page }) => { await asCustomer(page); await page.goto('/kitchen'); await expect(page.getByRole('heading', { name: 'Admins only' })).toBeVisible() })

test('birthday: save it, use the coupon from the cart, once', async ({ page }) => {
  await asCustomer(page); const [, month, day] = india()
  await page.getByRole('button', { name: 'Save birthday' }).click(); await expect(page.locator('#bday-err')).toBeVisible()
  await page.locator('#bday-day').selectOption(String(day)); await page.locator('#bday-month').selectOption(String(month)); await page.getByRole('button', { name: 'Save birthday' }).click()
  await expect(page.getByText(/Your code is BDAY/)).toBeVisible()
  await addFromMenu(page, 'Vanilla Bean'); await page.goto('/cart'); await page.locator('.bday-offer').getByRole('button', { name: 'Use it' }).click()
  await expect(page.locator('.bg-success-subtle')).toContainText('BDAY'); await expect(page.locator('.bday-offer')).toHaveCount(0)
  await page.goto('/checkout'); await fillDelivery(page); await payButton(page).click(); await placed(page); await expect(page.locator('.receipt')).toContainText('BDAY')
  await page.goto('/account'); await expect(page.getByText('You used your treat')).toBeVisible()
  await page.getByRole('button', { name: 'Remove' }).click(); await expect(page.locator('#bday-day')).toBeVisible()
})

test('forgot password: ask for a link; a wrong or cut-off link says what to do', async ({ page, watch }) => {
  watch.allow(/HTTP 400 POST .*\/auth\/reset/)
  const c = await newCustomer(); await page.goto('/login'); await page.getByRole('link', { name: 'Forgot your password?' }).click()
  await page.getByRole('button', { name: 'Send the link' }).click(); await expect(page.locator('#email-err')).toBeVisible()
  await page.locator('#email').fill(c.email); await page.getByRole('button', { name: 'Send the link' }).click(); await expect(page.locator('main [role=status]')).toContainText(c.email)
  await page.goto('/reset-password'); await expect(page.getByText('This link is not complete')).toBeVisible()
  await page.goto('/about'); await page.goto(`/reset-password#${code()}`); await page.locator('#password').fill('Different99'); await page.locator('#confirm').fill('Different99')
  await page.getByRole('button', { name: 'Save new password' }).click(); await expect(page.getByText('This link is no longer valid')).toBeVisible(); await expect(page.getByRole('link', { name: 'Ask for a new link' })).toBeVisible()
})

for (const lang of ['en', 'hi']) test(`order page: the names of the five steps do not overlap on small phones (${lang})`, async ({ page }) => {
  const id = (await place(order())).json.code, token = await adminToken(); await page.addInitScript((l) => localStorage.setItem('scoopy-delight:lang', l), lang)
  for (const [i, status] of [null, 'PREPARING', 'READY', 'OUT', 'DELIVERED'].entries()) {
    if (status) await call('PATCH', '/api/admin/orders/status', { token, body: { codes: [id], status } })
    await page.goto(`/track/${id}`); await expect(page.locator('.track-steps li').nth(i)).toHaveClass('current')
    for (const width of [320, 360, 390, 412]) {
      await page.setViewportSize({ width, height: 800 })
      const over = await page.evaluate(() => {
        const boxes = [...document.querySelectorAll('.track-steps li > span:last-child')].filter((e) => e.offsetWidth > 1).map((e) => { const r = document.createRange(); r.selectNodeContents(e.firstChild); return r.getBoundingClientRect() })
        return boxes.slice(1).map((b, k) => Math.round(boxes[k].right - b.left)).filter((n) => n > 0)
      })
      expect.soft(over, `${status} at ${width}`).toEqual([])
    }
  }
})
