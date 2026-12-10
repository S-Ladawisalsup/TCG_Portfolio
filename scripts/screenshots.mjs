// Usage: npm run screenshots  → writes PNGs to screenshots/
// Needs `npm run build && npx vite preview --port 4173` running (the npm script does it).
import { chromium, devices } from '@playwright/test'
import { existsSync, mkdirSync } from 'node:fs'
import { homedir } from 'node:os'

const localLibs = `${homedir()}/.cache/ms-playwright/local-libs/root/usr/lib/x86_64-linux-gnu`
const env = existsSync(localLibs)
  ? { ...process.env, LD_LIBRARY_PATH: [localLibs, process.env.LD_LIBRARY_PATH].filter(Boolean).join(':') }
  : process.env

const BASE = process.env.BASE_URL ?? 'http://localhost:4173/TCG_Portfolio/'
const OUT = 'screenshots'
const VIEWPORTS = {
  mobile: { ...devices['iPhone 13'], defaultBrowserType: undefined },
  tablet: { viewport: { width: 820, height: 1180 }, deviceScaleFactor: 1 },
  desktop: { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 },
}
const PAGES = {
  collections: '#/collections',
  'collection-detail': '#/collections/demo-main',
  search: '#/search',
  'search-results': async (page) => {
    await page.goto(`${BASE}#/collections`) // leave and re-enter to reset the search steps
    await page.goto(`${BASE}#/search`)
    await page.getByRole('button', { name: 'One Piece' }).click()
    await page.getByRole('button', { name: 'EN', exact: true }).click()
    await page.getByPlaceholder(/Card code/).fill('OP01-001')
    await page.getByRole('button', { name: 'Add OP01-001', exact: true }).waitFor()
    await page.waitForFunction(() => [...document.querySelectorAll('main img')].every((i) => i.complete), null, { timeout: 60_000 })
  },
  // runs right after search-results, so the results are already on screen
  'add-sheet': async (page) => {
    await page.getByRole('button', { name: 'Add OP01-001', exact: true }).click()
  },
  history: '#/history',
  settings: '#/settings',
}

mkdirSync(OUT, { recursive: true })
const browser = await chromium.launch({ env })
const errors = []
for (const [vpName, vp] of Object.entries(VIEWPORTS)) {
  const ctx = await browser.newContext(vp)
  const page = await ctx.newPage()
  page.setDefaultTimeout(30_000) // real card APIs + image proxy
  page.on('pageerror', (e) => errors.push(`[${vpName}] ${e.message}`))
  page.on('console', (m) => m.type() === 'error' && errors.push(`[${vpName}] console: ${m.text()}`))
  await page.goto(BASE)
  await page.screenshot({ path: `${OUT}/${vpName}-empty.png` })
  await page.goto(`${BASE}#/settings`)
  await page.getByRole('button', { name: 'Load demo data' }).click()
  await page.getByRole('status').waitFor({ state: 'detached' }) // let the toast fade
  for (const [name, target] of Object.entries(PAGES)) {
    try {
      if (typeof target === 'string') await page.goto(`${BASE}${target}`)
      else await target(page)
      await page.waitForTimeout(300)
      await page.screenshot({ path: `${OUT}/${vpName}-${name}.png`, fullPage: vpName !== 'mobile' })
    } catch (e) {
      errors.push(`[${vpName}] ${name}: ${e.message.split('\n')[0]}`)
    }
    // close any open sheet (Escape inside a search box would clear it, so only when a dialog is open)
    if (await page.getByRole('dialog').count()) await page.keyboard.press('Escape')
  }
  await ctx.close()
}
await browser.close()
console.log(errors.length ? `Errors:\n${errors.join('\n')}` : 'No console errors')
