import { test, expect } from '@playwright/test'
import { openApp, mockLorcana, openLorcanaSearch } from './helpers.js'

test.beforeEach(async ({ page, context }) => {
  await mockLorcana(context)
  await openApp(page)
})

const rows = (page) => page.locator('main ul li')
const input = (page) => page.getByPlaceholder(/Set-number/)

test('EN: set-number → Normal + Foil with their own THB prices, Lorcast image', async ({ page }) => {
  await openLorcanaSearch(page, 'EN')
  await input(page).fill('1-115')
  await expect(rows(page)).toHaveCount(2)
  await expect(rows(page).nth(0)).toContainText('Normal')
  await expect(rows(page).nth(0)).toContainText('Mickey Mouse – Brave Little Tailor')
  await expect(rows(page).nth(0).getByTestId('price')).toHaveText('฿369.24') // $10.86 × 34
  await expect(rows(page).nth(1)).toContainText('Foil')
  await expect(rows(page).nth(1).getByTestId('price')).toHaveText('฿2,749') // $80.86 × 34
  await expect(rows(page).nth(0).locator('img')).toHaveAttribute('src', /cards\.lorcast\.io/)
})

test('EN: Enchanted is foil only; promo is normal only; set code is case-insensitive', async ({ page }) => {
  await openLorcanaSearch(page, 'EN')
  await input(page).fill('1-207')
  await expect(rows(page)).toHaveCount(1)
  await expect(rows(page).first()).toContainText('Foil')
  await input(page).fill('p1-1')
  await expect(rows(page)).toHaveCount(1)
  await expect(rows(page).first()).toContainText('P1-1 · Normal')
})

test('accepts 1/115 and leading zeros (14-006)', async ({ page }) => {
  await openLorcanaSearch(page, 'EN')
  await input(page).fill('1/115')
  await expect(rows(page)).toHaveCount(2)
  await input(page).fill('14-006')
  await expect(rows(page).first()).toContainText('Miriam Mendelsohn')
})

test('JP set 11+: Takara Tomy image built from the English name, price "-"', async ({ page }) => {
  await openLorcanaSearch(page, 'JP')
  await input(page).fill('14-6')
  await expect(rows(page)).toHaveCount(2)
  await expect(rows(page).first().locator('img'))
    .toHaveAttribute('src', /weserv.*takaratomy.*006_DLCS14_MiriamMendelsohn_FrontRowFan_JA\.png/)
  await expect(rows(page).first().getByTestId('price')).toHaveText('-')
  await expect(rows(page).first()).toContainText('Miriam Mendelsohn') // English text
})

test('JP image name strips accents and punctuation', async ({ page }) => {
  await openLorcanaSearch(page, 'JP')
  await input(page).fill('11-1')
  await expect(rows(page).first().locator('img')).toHaveAttribute('src', /001_DLCS11_AgustinMadrigal_GrandmasHelper_JA/)
})

test('JP set 1–10: says there is no JP image instead of showing a wrong one', async ({ page }) => {
  await openLorcanaSearch(page, 'JP')
  await input(page).fill('1-115')
  await expect(rows(page)).toHaveCount(2)
  await expect(rows(page).first()).toContainText('ยังไม่มีรูปการ์ด JP ของชุดนี้')
  await expect(rows(page).first().locator('img')).toHaveCount(0)
  await expect(page.getByTestId('search-status')).toContainText('ยังไม่มีรูปการ์ด JP')
})

test('unknown card → not found; detail shows Lorcana stats + text', async ({ page }) => {
  await openLorcanaSearch(page, 'EN')
  await input(page).fill('1-999')
  await expect(page.locator('main').getByText(/ไม่พบการ์ดรหัส/)).toBeVisible()
  await input(page).fill('1-115')
  await page.getByRole('button', { name: 'Details 1-115:normal' }).click()
  const dialog = page.getByRole('dialog')
  await expect(dialog).toContainText('5 / 5')
  await expect(dialog).toContainText('8 · Inkwell')
  await expect(dialog.getByTestId('effect')).toContainText('Evasive')
})
