import { defineConfig, devices } from '@playwright/test'

if (!process.env.E2E_URL || process.env.E2E_DISPOSABLE !== 'yes') throw new Error('Set E2E_URL and E2E_DISPOSABLE=yes. These tests change data: see README.md')
const browser = { channel: process.env.E2E_CHANNEL ?? 'msedge', baseURL: process.env.E2E_URL, serviceWorkers: 'block', screenshot: 'only-on-failure', actionTimeout: 8000, reducedMotion: 'reduce', launchOptions: { args: ['--enable-gpu', '--ignore-gpu-blocklist', ...(process.platform === 'win32' ? ['--use-angle=d3d11'] : [])] } }
export default defineConfig({
  globalSetup: './setup.js', testDir: '.', outputDir: 'results/failures', timeout: 45000, workers: 2, fullyParallel: false, expect: { timeout: 8000 },
  reporter: [['list'], ['json', { outputFile: 'results/report.json' }]],
  projects: [
    { name: 'api', testMatch: 'api.spec.js' },
    { name: 'mobile', testMatch: ['ui.spec.js', 'features.spec.js', 'a11y.spec.js', 'themes.spec.js', 'hindi.spec.js', 'motion.spec.js'], use: { ...browser, viewport: { width: 375, height: 812 }, isMobile: true, hasTouch: true } },
    // Safari's engine, as on every iPhone. Once: npx playwright install webkit
    { name: 'iphone', testMatch: ['ui.spec.js', 'features.spec.js'], use: { ...devices['iPhone 13'], baseURL: browser.baseURL, serviceWorkers: 'block', screenshot: 'only-on-failure', actionTimeout: 8000, reducedMotion: 'reduce' } },
    { name: 'desktop', testMatch: ['ui.spec.js', 'features.spec.js', 'a11y.spec.js', 'themes.spec.js', 'hindi.spec.js', 'motion.spec.js'], use: { ...browser, viewport: { width: 1280, height: 800 } } },
  ],
})
