import { AxeBuilder } from '@axe-core/playwright'
import { SEASON_IDS } from '../../src/shared/data/seasons.js'
import { expect, test } from './ui.js'

test.describe.configure({ mode: 'parallel' })
const PAGES = ['/', '/menu', '/about', '/nope']

/** The theme is only answered to this browser, so the shop's real setting never changes and tests cannot disturb each other. */
for (const id of SEASON_IDS) for (const dark of [false, true]) test(`theme ${id}, ${dark ? 'dark, Hindi' : 'light, English'}: titles fit and colours are readable`, async ({ page }) => {
  await page.route('**/api/theme', (r) => r.fulfill({ json: { mode: 'manual', manual: id, fallback: 'classic', schedule: [] } }))
  await page.emulateMedia({ colorScheme: dark ? 'dark' : 'light' })
  await page.addInitScript((lang) => localStorage.setItem('scoopy-delight:lang', lang), dark ? 'hi' : 'en')
  const problems = []
  for (const path of PAGES) {
    await page.goto(path); await expect(page.locator('html')).toHaveAttribute('data-season', id)
    await page.evaluate(() => document.fonts.ready); await page.waitForTimeout(500)
    const wide = await page.evaluate(() => [
      ...(document.documentElement.scrollWidth > document.documentElement.clientWidth ? ['page wider than the screen'] : []),
      ...[...document.querySelectorAll('h1, h2, .brand-word, .btn, .chip')].filter((e) => { const b = e.getBoundingClientRect(); return b.width > 1 && e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== 'inline' }).map((e) => `cut off: ${e.textContent.trim().slice(0, 40)}`),
    ])
    const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze()
    problems.push(...wide.map((w) => `${path} ${w}`), ...violations.map((v) => `${path} ${v.id}: ${v.nodes.slice(0, 3).map((n) => n.target.join(' ')).join(' | ')} (${v.nodes.length})`))
  }
  expect(problems).toEqual([])
})

test('the Christmas banner counts the days before Christmas and stops after it, in Hindi too', async ({ page }) => {
  await page.clock.setFixedTime(new Date(2026, 11, 20, 12))
  await page.route('**/api/theme', (r) => r.fulfill({ json: { mode: 'manual', manual: 'christmas', fallback: 'classic', schedule: [] } }))
  await page.addInitScript(() => localStorage.setItem('scoopy-delight:lang', 'hi'))
  await page.goto('/'); const banner = page.locator('.xmas-banner')
  await expect(banner).toContainText('क्रिसमस'); await expect(banner).toContainText('10% की छूट')
  expect((await banner.innerText()).replace('XMAS10', '')).not.toMatch(/[A-Za-z]/)
  await expect(banner).toContainText('5 दिन'); await page.clock.setFixedTime(new Date(2026, 11, 28, 12)); await page.reload()
  await expect(banner).toContainText('10% की छूट'); await expect(banner).not.toContainText('दिन बाकी')
})
