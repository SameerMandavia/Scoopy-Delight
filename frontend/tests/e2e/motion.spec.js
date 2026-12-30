import { AxeBuilder } from '@axe-core/playwright'
import { SEASON_IDS } from '../../src/shared/data/seasons.js'
import { adminToken, call, order, place } from './client.js'
import { expect, isPhone, test } from './ui.js'

/** The animations a visitor sees without "Reduce animations". The 3D tests are skipped on a computer without graphics. */
test.use({ contextOptions: { reducedMotion: 'no-preference' } })
test.beforeEach(async ({ page }) => { await page.emulateMedia({ reducedMotion: 'no-preference' }) })
const cone = (page) => page.locator('.cone-3d')
const names = (page) => page.locator('.cone-pick').allInnerTexts()
async function home3D(page) {
  await page.goto('/')
  const able = await page.evaluate(() => !!document.createElement('canvas').getContext('webgl2', { failIfMajorPerformanceCaveat: true }))
  test.skip(!able, 'no 3D graphics here')
  await expect(cone(page)).toHaveClass(/is-on/, { timeout: 15000 }); await page.waitForTimeout(700)
  await page.locator('.hero-cone-wrap').scrollIntoViewIfNeeded()
  return cone(page).locator('canvas').boundingBox()
}
const drag = async (page, b, dx) => { const x = b.x + b.width / 2, y = b.y + b.height * 0.4; await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.move(x + dx / 2, y, { steps: 4 }); await page.mouse.move(x + dx, y, { steps: 4 }); await page.mouse.up() }

test('3D cone: a tap changes that scoop, a drag only turns it, the list still works', async ({ page }) => {
  const b = await home3D(page); const first = await names(page)
  for (const [i, y] of [[0, 130], [1, 215], [2, 300]]) { // top, middle, bottom
    const was = await names(page); await page.mouse.click(b.x + b.width / 2, b.y + (b.height * y) / 552)
    await expect.poll(async () => (await names(page))[i]).not.toBe(was[i]); const now = await names(page); expect(now.filter((n, k) => n !== was[k])).toHaveLength(1)
  }
  const second = await names(page); expect(second).not.toEqual(first)
  await drag(page, b, 60); await page.waitForTimeout(200); expect(await names(page)).toEqual(second)
  await page.locator('.cone-pick').first().click(); await expect.poll(() => names(page)).not.toEqual(second)
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0)
})
test('3D cone: it really turns, and stops with "Reduce animations"', async ({ page }) => {
  await home3D(page); const c = cone(page).locator('canvas'); const a = await c.screenshot(); await page.waitForTimeout(900); expect(a.equals(await c.screenshot())).toBe(false)
  await page.locator('footer').getByRole('button', { name: /Reduce animations/ }).click()
  await expect(cone(page).locator('canvas')).toHaveCount(0); await expect(page.locator('.hero-cone')).not.toHaveClass(/is-away/)
})
test('3D cone: leaving and coming back works, and nothing is left behind', async ({ page }) => {
  await home3D(page)
  for (let i = 0; i < 2; i++) {
    await page.evaluate(() => { history.pushState({}, '', '/about'); dispatchEvent(new PopStateEvent('popstate')) }); await expect(page.locator('.values')).toBeVisible(); await expect(page.locator('canvas')).toHaveCount(0)
    await page.goBack(); await expect(cone(page)).toHaveClass(/is-on/, { timeout: 15000 }); await expect(page.locator('.cone-3d canvas')).toHaveCount(1)
  }
})
test('3D cone: if the graphics stop, the flat cone is back', async ({ page }) => {
  await home3D(page); await page.evaluate(() => document.querySelector('.cone-3d canvas').getContext('webgl2').getExtension('WEBGL_lose_context').loseContext())
  await expect(page.locator('.hero-cone')).not.toHaveClass(/is-away/); await expect(page.locator('.cone-3d canvas')).toHaveCount(0)
})
test('3D cone: if its file cannot be loaded, the flat cone stays', async ({ page, watch }) => {
  watch.allow(/three-|coneScene-/); await page.route(/assets\/(three|coneScene)-/, (r) => r.abort())
  await page.goto('/'); await page.waitForTimeout(3500); await expect(page.locator('.hero-cone')).not.toHaveClass(/is-away/); await expect(cone(page).locator('canvas')).toHaveCount(0)
})
test('the big 3D file is not loaded on pages without a 3D cone', async ({ page }) => {
  const got = []; page.on('request', (r) => { if (/three-/.test(r.url())) got.push(r.url()) })
  await page.goto('/menu'); await page.waitForTimeout(3000); expect(got).toEqual([])
})
test('home with every animation on: no accessibility problems, freezer scoops arrive', async ({ page }) => {
  await page.goto('/'); await page.waitForTimeout(3500)
  const scoop = page.locator('.tub-scoops i').first(); await expect(scoop).toHaveCSS('opacity', '0')
  await page.locator('.counter').scrollIntoViewIfNeeded(); await page.locator('#tubs-title').evaluate((e) => e.scrollIntoView()); await expect(scoop).toHaveCSS('opacity', '1')
  await page.waitForTimeout(1500)
  const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze()
  expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(' | ')}`)).toEqual([])
})
test('flavour pictures lean towards the mouse and go back', async ({ page }) => {
  test.skip(isPhone(page), 'needs a mouse'); await page.goto('/menu')
  const pic = page.locator('.fl-card .img-wrap').first(); const b = await pic.boundingBox(); const turn = () => pic.evaluate((e) => getComputedStyle(e).transform)
  await page.mouse.move(b.x + 15, b.y + 15); await page.waitForTimeout(400); const left = await turn(); await page.mouse.move(b.x + b.width - 15, b.y + 15); await page.waitForTimeout(400); expect(await turn()).not.toBe(left)
  await page.mouse.move(5, 5); await page.waitForTimeout(400); expect(await pic.evaluate((e) => e.style.getPropertyValue('--ry'))).toBe('')
  await page.locator('.fl-card').first().hover(); await page.locator('.qv-btn').first().click(); await expect(page.locator('.qv-card')).toBeVisible()
})

// the sundae builder: y places in the 3D picture (-62 to 556), bottom scoop first, for 2 and 3 scoops
const PLACES = { Medium: [258, 175], Large: [300, 217, 134] }
async function ready3D(page, box = '.sundae-stage') {
  const able = await page.evaluate(() => !!document.createElement('canvas').getContext('webgl2', { failIfMajorPerformanceCaveat: true }))
  test.skip(!able, 'no 3D graphics here')
  await expect(cone(page)).toHaveClass(/is-on/, { timeout: 15000 }); await page.locator(box).scrollIntoViewIfNeeded(); await page.waitForTimeout(500)
}
const build3D = async (page) => { await page.goto('/build'); await ready3D(page) }
/** How much of the 3D picture is filled, in percent: 0 means that nothing is drawn. */
const filled = (page) => page.evaluate(async () => {
  const from = document.querySelector('.cone-3d canvas'), to = document.createElement('canvas'); to.width = 60; to.height = 110; const g = to.getContext('2d', { willReadFrequently: true }); let best = 0
  for (let n = 0; n < 6; n++) { await new Promise(requestAnimationFrame); g.clearRect(0, 0, 60, 110); g.drawImage(from, 0, 0, 60, 110); const d = g.getImageData(0, 0, 60, 110).data; let c = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 128) c++; best = Math.max(best, c) }
  return Math.round((best / 66))
})
const chosen = (page) => page.locator('.scoop-tabs button').evaluateAll((all) => all.findIndex((b) => b.getAttribute('aria-pressed') === 'true'))
const size = async (page, name) => { await page.locator('.opt', { hasText: name }).click(); await page.waitForTimeout(900); await page.evaluate(() => scrollTo(0, 0)); await page.waitForTimeout(300) }
const tapScoop = async (page, y) => { const b = await cone(page).locator('canvas').boundingBox(); await page.mouse.click(b.x + b.width / 2, b.y + (b.height * (y + 62)) / 618) }

test('builder in 3D: tapping a scoop chooses it, dragging does not, for 2 and 3 scoops', async ({ page }) => {
  await build3D(page)
  for (const name of ['Large', 'Medium']) {
    await size(page, name); const places = PLACES[name]
    await expect(page.locator('.scoop-tabs button')).toHaveCount(places.length)
    for (const i of [...places.keys()].reverse()) { await tapScoop(page, places[i]); await expect.poll(() => chosen(page)).toBe(i) }
    await drag(page, await cone(page).locator('canvas').boundingBox(), 60); expect(await chosen(page)).toBe(0)
  }
  // the scoop that was tapped is the one that gets the new flavour, and the price and cart still work
  await tapScoop(page, PLACES.Medium[1]); await expect.poll(() => chosen(page)).toBe(1)
  await page.locator('.flav-chip:has([name^=scoop])').nth(3).click(); await expect(page.locator('.scoop-tabs button').nth(1)).toContainText((await page.locator('.flav-chip:has([name^=scoop])').nth(3).innerText()).trim())
})
test('builder in 3D: changing size and toppings keeps the 3D cone, the price and the layout right', async ({ page }) => {
  await build3D(page)
  const before = await page.getByTestId('live-price').innerText(); const tops = page.locator('.flav-chip:has([type=checkbox])'); const n = await tops.count(); expect(n).toBe(6)
  for (let i = 0; i < n; i++) await tops.nth(i).click()
  expect(await page.getByTestId('live-price').innerText()).not.toBe(before)
  for (const name of ['Small', 'Large', 'Medium']) await size(page, name)
  for (let i = 0; i < n; i++) await tops.nth(i).click()
  await expect(page.getByTestId('live-price')).toHaveText(before); await expect(cone(page)).toHaveClass(/is-on/); await expect(page.locator('.cone-3d canvas')).toHaveCount(1)
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0)
})
test('builder in 3D: a cup instead of a cone, and back', async ({ page }) => {
  await build3D(page); const cone3 = await filled(page)
  await page.locator('.flav-chip', { hasText: 'Paper cup' }).click(); await page.waitForTimeout(1200); expect(await filled(page)).toBeGreaterThan(cone3) // a cup is wider
  await page.locator('.flav-chip', { hasText: 'Waffle cone' }).click(); await page.waitForTimeout(1200); expect(Math.abs(await filled(page) - cone3)).toBeLessThanOrEqual(2)
})
test('builder in 3D: no accessibility problems, and "Reduce animations" brings the flat drawing back', async ({ page }) => {
  await build3D(page)
  const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze()
  expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(' | ')}`)).toEqual([])
  await page.locator('footer').getByRole('button', { name: /Reduce animations/ }).click()
  await expect(cone(page).locator('canvas')).toHaveCount(0); await expect(page.locator('.sundae-flat')).not.toHaveClass(/is-away/); await expect(page.locator('.stage-hint')).toHaveCount(0)
})

test('flavour page in 3D: the cone follows size and toppings, the price and cart still work, no accessibility problems', async ({ page }) => {
  await page.goto('/menu/mint-chip'); await ready3D(page, '.photo-3d')
  const small = await filled(page); expect(small).toBeGreaterThan(5)
  await page.locator('.opt').nth(2).click(); await page.waitForTimeout(1800); expect(await filled(page)).toBeGreaterThan(small + 5)
  for (let i = 0; i < 6; i++) await page.locator('.flav-chip').nth(i).click()
  await page.waitForTimeout(500); await expect(page.locator('.photo-3d img')).toHaveAttribute('alt', /Mint Chip/)
  const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze()
  expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(' | ')}`)).toEqual([])
  await page.locator('.buy-row').getByRole('button', { name: 'Add to Cart' }).click(); await expect(page.getByText('Mint Chip added!')).toBeVisible()
  await page.mouse.move(2, 200); await expect(page.locator('.sd-toast')).toHaveCount(0, { timeout: 12000 }) // the message goes away by itself
  await page.locator('footer').getByRole('button', { name: /Reduce animations/ }).click(); await expect(page.locator('canvas')).toHaveCount(0); await expect(page.locator('.photo-3d .sundae-flat')).toHaveCSS('opacity', '1')
})
for (const [name, item] of [['one scoop, no toppings', { size: 'small' }], ['three scoops with toppings', { size: 'large', toppings: ['sprinkles', 'cream', 'cherry'] }]])
  test(`order page in 3D: the sundae is built while the order moves (${name})`, async ({ page }) => {
    const o = (await place(order({ items: [{ flavourId: 'mint-chip', qty: 1, ...item }] }))).json; await page.goto(`/track/${o.code}`); await ready3D(page, '.order-cone')
    const token = await adminToken(), empty = await filled(page); expect(empty).toBeGreaterThan(3); let last = empty
    for (const [i, status] of ['PREPARING', 'READY', 'OUT', 'DELIVERED'].entries()) {
      await call('PATCH', '/api/admin/orders/status', { token, body: { codes: [o.code], status } })
      await expect(page.locator('.track-steps li').nth(i + 1)).toHaveClass('current', { timeout: 12000 }); await page.waitForTimeout(4200); last = await filled(page); expect(last, status).toBeGreaterThan(empty + 4)
    }
    await expect(page.locator('.order-cone canvas')).toHaveCount(1)
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0)
    const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze()
    expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(' | ')}`)).toEqual([])
  })
const MIXED = [{ flavourId: 'mint-chip', size: 'small', qty: 2 }, { flavourId: 'custom-sundae', size: 'large', qty: 1, vessel: 'cup', toppings: ['cream', 'cherry'], scoops: ['vanilla-bean', 'rose-kulfi', 'mint-chip'] }, { flavourId: 'rose-kulfi', size: 'medium', qty: 1, toppings: ['nuts'] }]
test('order page: every item can be shown, one 3D cone at a time', async ({ page }) => {
  const o = (await place(order({ items: MIXED }))).json; await call('PATCH', '/api/admin/orders/status', { token: await adminToken(), body: { codes: [o.code], status: 'OUT' } })
  await page.goto(`/track/${o.code}`); await ready3D(page, '.order-cone'); const picks = page.getByRole('group', { name: 'Items in this order' }).getByRole('button'); await expect(picks).toHaveCount(3)
  expect(new Set(await picks.locator('img').evaluateAll((all) => all.map((i) => i.naturalWidth > 0 && i.src))).size).toBe(3); await expect(picks.first()).toHaveAttribute('aria-pressed', 'true')
  for (const name of [/1 × Custom Sundae, Large, Paper cup/, /1 × Rose Kulfi/, /2 × Mint Chip/]) { await picks.filter({ has: page.locator('img') }).and(page.getByRole('button', { name })).click(); await expect(page.getByRole('button', { name })).toHaveAttribute('aria-pressed', 'true'); await ready3D(page, '.order-cone'); await expect(page.locator('canvas')).toHaveCount(1) }
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0)
  expect((await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze()).violations.map((v) => v.id)).toEqual([])
})
test('order page: every item with "Reduce animations", with the keyboard', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' }); const o = (await place(order({ items: MIXED }))).json; await call('PATCH', '/api/admin/orders/status', { token: await adminToken(), body: { codes: [o.code], status: 'PREPARING' } })
  await page.goto(`/track/${o.code}`); const scoops = page.locator('.order-cone .sundae-svg circle'); await expect(scoops).toHaveCount(1)
  await page.getByRole('button', { name: /Custom Sundae/ }).focus(); await page.keyboard.press('Enter'); await expect(scoops).toHaveCount(3); await expect(page.locator('canvas')).toHaveCount(0)
})
test('order page with "Reduce animations": the flat drawing shows the same steps', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' }); const o = (await place(order())).json; await page.goto(`/track/${o.code}`)
  const scoops = page.locator('.order-cone .sundae-svg circle'); await expect(page.locator('.order-cone .sundae-svg')).toBeVisible(); await expect(scoops).toHaveCount(0)
  await call('PATCH', '/api/admin/orders/status', { token: await adminToken(), body: { codes: [o.code], status: 'PREPARING' } })
  await expect(scoops).toHaveCount(1, { timeout: 12000 }); await expect(page.locator('canvas')).toHaveCount(0)
})
for (const id of SEASON_IDS) test(`3D cone in the ${id} theme`, async ({ page }) => {
  await page.route('**/api/theme', (r) => r.fulfill({ json: { mode: 'manual', manual: id, fallback: 'classic', schedule: [] } }))
  await page.goto('/'); await ready3D(page, '.hero-cone-wrap'); await expect(page.locator('html')).toHaveAttribute('data-season', id)
  expect(await filled(page)).toBeGreaterThan(25); await expect(page.locator('.cone-3d canvas')).toHaveCount(1)
})

// ---------- "See it on your table" (AR). Real phones cannot be driven from here: these tests only pretend that the browser can do it. ----------
const arButton = (page) => page.getByRole('button', { name: 'See it on your table' })
test('AR: no button on a device that cannot do it', async ({ page }) => {
  await page.goto('/build'); await expect(page.locator('.sundae-stage')).toBeVisible(); await page.waitForTimeout(500); await expect(arButton(page)).toHaveCount(0)
})
test('AR on iPhone: opens the viewer with a model file of this very sundae', async ({ page }) => {
  await page.addInitScript(() => {
    const real = DOMTokenList.prototype.supports; DOMTokenList.prototype.supports = function (x) { return x === 'ar' || real.call(this, x) }
    window.opened = []
    const click = HTMLAnchorElement.prototype.click
    HTMLAnchorElement.prototype.click = function () { if (this.rel !== 'ar') return click.call(this); window.opened.push(fetch(this.href).then((r) => r.arrayBuffer()).then((b) => ({ picture: this.firstChild?.tagName, start: String.fromCharCode(...new Uint8Array(b, 0, 2)), size: b.byteLength, text: new TextDecoder().decode(b) })).then(({ text, ...o }) => ({ ...o, meshes: text.match(/def Mesh/g).length }))) }
  })
  for (const path of ['/build', '/menu/mint-chip']) {
    await page.goto(path); await arButton(page).click(); await expect.poll(() => page.evaluate(() => window.opened.length), { timeout: 15000 }).toBe(1)
    const plain = await page.evaluate(() => window.opened[0]); expect(plain).toMatchObject({ picture: 'IMG', start: 'PK' }); expect(plain.size).toBeGreaterThan(200000)
    await expect(arButton(page)).toBeEnabled(); await page.locator('.flav-chip', { hasText: 'Rainbow Sprinkles' }).click(); await arButton(page).click(); await expect.poll(() => page.evaluate(() => window.opened.length), { timeout: 15000 }).toBe(2)
    expect((await page.evaluate(() => window.opened[1])).meshes).toBeGreaterThan(plain.meshes); await expect(page.locator('a[rel=ar]')).toHaveCount(0)
  }
})
test('AR on Android: when the camera is refused, a message says so and the page still works', async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(navigator, 'xr', { configurable: true, value: { isSessionSupported: async (m) => m === 'immersive-ar', requestSession: async () => { throw new DOMException('no', 'NotAllowedError') } } }))
  await page.goto('/build'); await arButton(page).click(); await expect(page.getByText('The camera view could not start.')).toBeVisible()
  await expect(page.locator('.ar-ui')).toHaveCount(0); await expect(arButton(page)).toBeEnabled()
  const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze(); expect(violations.map((v) => v.id)).toEqual([])
})
