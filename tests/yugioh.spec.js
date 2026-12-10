import { test, expect } from '@playwright/test'
import { openApp, mockYugioh, openYugiohSearch } from './helpers.js'

let calls
test.beforeEach(async ({ page, context }) => {
  calls = await mockYugioh(context)
  await openApp(page)
})

const rows = (page) => page.locator('main ul li')
const codeInput = (page) => page.getByPlaceholder(/Set code/)

test('EN: set code → English card, EN scan (1st Edition preferred), YGOPRODeck price in THB', async ({ page }) => {
  await openYugiohSearch(page, 'EN')
  await codeInput(page).fill('lob-en001')
  await expect(rows(page)).toHaveCount(1)
  await expect(rows(page).first()).toContainText('Blue-Eyes White Dragon')
  await expect(rows(page).first()).toContainText('Ultra Rare')
  await expect(rows(page).first().getByTestId('price')).toHaveText('฿8,614') // $253.34 × 34, looked up live
  await expect(rows(page).first().locator('img')).toHaveAttribute('src', /weserv.*img\.yugipedia\.com.*LOB-EN-UR-1E/)
})

test('EN: one code with several rarities → one version each; stored price used, missing → "-"', async ({ page }) => {
  await openYugiohSearch(page, 'EN')
  await codeInput(page).fill('MAMO-EN038')
  await expect(rows(page)).toHaveCount(2)
  await expect(rows(page).nth(0)).toContainText('Secret Rare')
  await expect(rows(page).nth(0).getByTestId('price')).toHaveText('฿425.00')
  await expect(rows(page).nth(1)).toContainText('Ultra Rare')
  await expect(rows(page).nth(1).getByTestId('price')).toHaveText('-')
  await expect(rows(page).nth(1).locator('img')).toHaveAttribute('src', /MAMO-EN-UR/)
})

test('EN: old-style code without "EN" (LOB-001) finds LOB-EN001', async ({ page }) => {
  await openYugiohSearch(page, 'EN')
  await codeInput(page).fill('LOB-001')
  await expect(rows(page)).toHaveCount(1)
  await expect(rows(page).first()).toContainText('LOB-EN001')
})

test('JP: Japanese code → English name/text, JP scan, price "-"', async ({ page }) => {
  await openYugiohSearch(page, 'JP')
  await codeInput(page).fill('SD5-JP001')
  await expect(rows(page)).toHaveCount(1)
  await expect(rows(page).first()).toContainText('Gilford the Legend')
  await expect(rows(page).first().getByTestId('price')).toHaveText('-')
  await expect(rows(page).first().locator('img')).toHaveAttribute('src', /SD5-JP-UR/)

  await page.getByRole('button', { name: /^Details / }).click()
  const dialog = page.getByRole('dialog')
  await expect(dialog.getByTestId('effect')).toContainText('Cannot be Special Summoned')
  await expect(dialog).toContainText('2600 / 2000')
  await expect(dialog).toContainText('JP image')
})

test('KR: Korean code → Korean scan', async ({ page }) => {
  await openYugiohSearch(page, 'KR')
  await codeInput(page).fill('SD5-KR001')
  await expect(rows(page)).toHaveCount(1)
  await expect(rows(page).first()).toContainText('Gilford the Legend')
  await expect(rows(page).first().locator('img')).toHaveAttribute('src', /SD5-KR-UR-1E/)
})

test('incomplete code does not hit Yugipedia; unknown code says not found', async ({ page }) => {
  await openYugiohSearch(page, 'JP')
  await codeInput(page).fill('SD5-JP0')
  await expect(page.getByTestId('search-status')).toContainText('พิมพ์รหัสการ์ดให้ครบ')
  await page.waitForTimeout(600)
  expect(calls.yugipedia).toBe(0)
  await expect(page.locator('main').getByText(/ไม่พบการ์ดรหัส/)).toHaveCount(0)

  await codeInput(page).fill('XYZ-JP999')
  await expect(page.locator('main').getByText(/ไม่พบการ์ดรหัส/)).toBeVisible()
})

test('Link monsters show Link rating', async ({ page }) => {
  await openYugiohSearch(page, 'EN')
  await codeInput(page).fill('MAMO-EN038')
  await page.getByRole('button', { name: 'Details MAMO-EN038:ScR' }).click()
  await expect(page.getByRole('dialog')).toContainText('Link')
  await expect(page.getByRole('dialog')).toContainText('2800 / —')
})

test('Yugipedia answers are cached: same search twice → no new requests', async ({ page }) => {
  await openYugiohSearch(page, 'JP')
  await codeInput(page).fill('SD5-JP001')
  await expect(rows(page)).toHaveCount(1)
  const after = calls.yugipedia
  await codeInput(page).fill('')
  await codeInput(page).fill('SD5-JP001')
  await expect(rows(page)).toHaveCount(1)
  expect(calls.yugipedia).toBe(after)
})

test('Yugipedia unreachable: retries once, then explains and offers Try again', async ({ page, context }) => {
  let n = 0
  await context.unroute('https://yugipedia.com/api.php**')
  await context.route('https://yugipedia.com/api.php**', (route) => { n++; return route.abort('failed') })
  await openYugiohSearch(page, 'JP')
  await codeInput(page).fill('SD5-JP001')
  await expect(page.getByRole('alert')).toContainText('ติดต่อ Yugipedia ไม่ได้')
  expect(n).toBe(2) // first try + one retry
  await expect(page.getByRole('button', { name: 'Try again' })).toBeVisible()

  // network comes back → Try again works
  await context.unroute('https://yugipedia.com/api.php**')
  await mockYugioh(context)
  await page.getByRole('button', { name: 'Try again' }).click()
  await expect(page.locator('main ul li')).toHaveCount(1)
})

test('no marketplace links for Yu-Gi-Oh! yet', async ({ page }) => {
  await openYugiohSearch(page, 'EN')
  await codeInput(page).fill('LOB-EN001')
  await page.getByRole('button', { name: /^Details / }).click()
  await expect(page.getByRole('dialog').getByTestId('effect')).toBeVisible()
  await expect(page.getByRole('dialog').getByTestId('market-links')).toHaveCount(0)
})
