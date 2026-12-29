import { expect, test as base } from '@playwright/test'
import { ADMIN, URL_, address, auth, call, newCustomer, newKitchen } from './client.js'

/** `watch.allow(/x/)`: a problem this test causes on purpose. Everything else in the console or network fails the test. */
export const test = base.extend({
  watch: [async ({ page }, use) => {
    const problems = [], allowed = []
    page.on('console', (m) => { if (m.type() === 'error' && !m.text().startsWith('Failed to load resource')) problems.push(`console: ${m.text()}`) })
    page.on('pageerror', (e) => problems.push(`page error: ${e.message}`))
    page.on('requestfailed', (r) => { if (!['net::ERR_ABORTED', 'Load request cancelled'].includes(r.failure()?.errorText)) problems.push(`request failed: ${r.method()} ${r.url()} ${r.failure()?.errorText}`) })
    page.on('response', (r) => { if (r.status() >= 400) problems.push(`HTTP ${r.status()} ${r.request().method()} ${r.url()}`) })
    // wait until the page is quiet, so a test never leaves in the middle of a request it checks later
    for (const name of ['goto', 'reload']) { const go = page[name].bind(page); page[name] = async (...args) => { const r = await go(...args); if (args.at(-1)?.waitUntil !== 'commit') await page.waitForLoadState('networkidle'); return r } }
    await use({ allow: (re) => allowed.push(re) })
    expect(problems.filter((p) => !allowed.some((re) => re.test(p))), 'console errors and failed requests').toEqual([])
  }, { auto: true }],
})
export { expect }

/** Puts a session in the browser, as if this person had logged in earlier. */
async function session(page, refresh, home = '/account', title = /^Hi, /) {
  const [name, value] = refresh.split('=')
  await page.context().addCookies([{ name, value, domain: new URL(URL_).hostname, path: '/api/auth', httpOnly: true, sameSite: 'Strict' }])
  await page.goto('/about')
  await page.evaluate((key) => localStorage.setItem(key, '1'), 'scoopy-delight:signed-in:v1')
  await page.goto(home); await expect(page.locator('h1')).toHaveText(title) // really logged in, so later checks mean something
}
export async function asCustomer(page, name) { const c = await newCustomer(name); await session(page, c.refresh); return c }
export async function asKitchen(page, name) { const k = await newKitchen(name); await session(page, k.refresh, '/kitchen', 'Kitchen'); return k }
export async function asAdmin(page) {
  const r = await auth('login', ADMIN)
  await session(page, r.cookies.map((c) => c.split(';')[0]).find((c) => c.startsWith('sd_refresh=')))
  return r.json.accessToken
}
export const isPhone = (page) => page.viewportSize().width < 992
/** Adds a small one from the menu, the way a customer does. */
export async function addFromMenu(page, ...names) {
  await page.goto('/menu')
  for (const name of names) await page.getByRole('button', { name: `Add to Cart, ${name}` }).click()
  await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('scoopy-delight:cart:v1'))?.items?.length ?? 0)).toBe(names.length)
}
export async function fillDelivery(page) {
  const a = address()
  await page.locator('#name').fill(a.customerName); await page.locator('#phone').fill(a.phone); await page.locator('#address').fill(a.address); await page.locator('#pin').fill(a.pin)
}
export const payButton = (page) => page.locator('#checkout-form button[type=submit]')
export async function placed(page) {
  await expect(page.getByRole('heading', { name: 'Order placed!' })).toBeVisible()
  return (await page.getByRole('link', { name: 'Track my order' }).getAttribute('href')).split('/').pop()
}
export const flavour = async (id) => (await call('GET', '/api/flavours')).json.items.find((f) => f.id === id)
