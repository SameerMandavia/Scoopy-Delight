import { AxeBuilder } from '@axe-core/playwright'
import { newCustomer, order, place } from './client.js'
import { addFromMenu, asAdmin, asCustomer, expect, test } from './ui.js'

test.describe.configure({ mode: 'parallel' }) // every test makes its own customer, so they can run side by side
const scan = async (page, where) => {
  await page.waitForLoadState('networkidle'); await page.waitForTimeout(500)
  const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze()
  expect(violations.map((v) => `${where}: [${v.impact}] ${v.id} - ${v.nodes.slice(0, 3).map((n) => n.target.join(' ')).join(' | ')} (${v.nodes.length})`)).toEqual([])
}
for (const p of ['/', '/menu', '/menu/mint-chip', '/build', '/login', '/signup', '/forgot-password', '/reset-password', '/reset-password#x', '/track', '/wishlist', '/about', '/contact', '/nope']) test(`axe: ${p}`, async ({ page }) => { await page.goto(p); await scan(page, p) })
test('axe: dark mode, home and menu', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' }); for (const p of ['/', '/menu']) { await page.goto(p); await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark'); await scan(page, `${p} dark`) }
})
test('axe: cart and checkout', async ({ page }) => { await addFromMenu(page, 'Mint Chip'); for (const p of ['/cart', '/checkout']) { await page.goto(p); await scan(page, p) } })
test('axe: account and tracking', async ({ page }) => { const c = await asCustomer(page); const o = (await place(order(), { token: c.token })).json; for (const p of ['/account', `/track/${o.code}`]) { await page.goto(p); await scan(page, p) } })
test('axe: gift checkout and kitchen, light and dark', async ({ page }) => {
  await addFromMenu(page, 'Mint Chip'); await page.goto('/checkout'); await page.getByLabel('This is a gift for someone').check(); await scan(page, 'gift')
  await place(order({ gift: { from: 'Asha Rao', phone: '9876500000', message: 'Hi!' } })); await asAdmin(page)
  for (const colorScheme of ['light', 'dark']) { await page.emulateMedia({ colorScheme }); await page.goto('/kitchen'); await expect(page.locator('.ticket').first()).toBeVisible(); await scan(page, `kitchen ${colorScheme}`) }
})
for (const tab of ['overview', 'orders', 'menu', 'coupons', 'customers', 'messages', 'reports', 'shop', 'staff', 'themes', 'activity']) test(`axe: admin ${tab}`, async ({ page }) => { await asAdmin(page); await page.goto(`/admin?tab=${tab}`); await scan(page, tab) })
test('keyboard: skip link first, then the header', async ({ page }) => { await newCustomer(); await page.goto('/'); await page.keyboard.press('Tab'); expect(await page.evaluate(() => document.activeElement.textContent)).toMatch(/skip/i) })
test('axe: flavour form with mistakes, and the form for a kitchen login', async ({ page }) => {
  await asAdmin(page); await page.goto('/admin?tab=menu'); await page.getByRole('button', { name: 'New flavour' }).click(); await page.getByRole('button', { name: 'Add to the menu' }).click(); await scan(page, 'flavour form')
  await page.goto('/admin?tab=staff'); await page.getByRole('button', { name: 'New kitchen login' }).click(); await page.getByRole('button', { name: 'Add login' }).click(); await scan(page, 'login form')
})
test('axe: closed shop, light and dark', async ({ page }) => {
  await page.route('**/api/shop', async (r) => { const res = await r.fetch(); await r.fulfill({ response: res, json: { ...(await res.json()), closed: { message: 'Happy Diwali!', until: null } } }) }) // only for this browser
  for (const colorScheme of ['light', 'dark']) { await page.emulateMedia({ colorScheme }); await page.goto('/'); await expect(page.locator('.closed-notice')).toBeVisible(); await scan(page, `closed ${colorScheme}`) }
})
