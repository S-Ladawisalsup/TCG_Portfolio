import { test, expect } from '@playwright/test'
import { openApp, mockPokemon, openPokemonSearch } from './helpers.js'

test.beforeEach(async ({ page, context }) => {
  await mockPokemon(context)
  await openApp(page)
})

const rows = (page) => page.locator('main ul li')
const input = (page) => page.getByPlaceholder(/Set-number/)

test('EN: set abbreviation as printed (SVI 025/198) → variants with TCGplayer THB prices', async ({ page }) => {
  await openPokemonSearch(page, 'EN')
  await input(page).fill('SVI 025/198')
  await expect(rows(page)).toHaveCount(2)
  await expect(rows(page).nth(0)).toContainText('SVI-025 · Normal')
  await expect(rows(page).nth(0)).toContainText('Toedscool')
  await expect(rows(page).nth(0).getByTestId('price')).toHaveText('฿3.06') // $0.09 × 34
  await expect(rows(page).nth(1)).toContainText('Reverse Holo')
  await expect(rows(page).nth(1).getByTestId('price')).toHaveText('฿8.16')
  await expect(rows(page).nth(0).locator('img')).toHaveAttribute('src', /assets\.tcgdex\.net\/x\/sv01-025\/low\.webp/)
})

test('EN: TCGdex set id also works and shows the printed abbreviation', async ({ page }) => {
  await openPokemonSearch(page, 'EN')
  await input(page).fill('sv03.5-151')
  await expect(rows(page)).toHaveCount(1)
  await expect(rows(page).first()).toContainText('MEW-151 · Holo')
  await expect(rows(page).first().getByTestId('price')).toHaveText('฿226.10')
})

test('JP: English name from the Pokédex, JP image, TCGplayer Japan price', async ({ page }) => {
  await openPokemonSearch(page, 'JP')
  await input(page).fill('sv8-25')
  await expect(rows(page)).toHaveCount(1)
  await expect(rows(page).first()).toContainText('SV8-025 · Normal')
  await expect(rows(page).first()).toContainText('Feebas')
  await expect(rows(page).first().getByTestId('price')).toHaveText('฿8.16') // $0.24 × 34

  await page.getByRole('button', { name: /^Details / }).click()
  const dialog = page.getByRole('dialog')
  await expect(dialog).toContainText('ヒンバス') // local card name kept as a detail row
  await expect(dialog.getByTestId('effect')).toContainText('ข้อความบนการ์ดภาษา JP')
  await expect(dialog.getByTestId('effect')).toContainText('はねる')
})

test('JP: Mega ex name, missing image note, no "None" rarity, no price → "-"', async ({ page }) => {
  await openPokemonSearch(page, 'JP')
  await input(page).fill('M2a-001')
  await expect(rows(page)).toHaveCount(1)
  await expect(rows(page).first()).toContainText('M2a-001')
  await expect(rows(page).first()).toContainText('Mega Pinsir ex')
  await expect(rows(page).first()).toContainText('ยังไม่มีรูปการ์ด JP')
  await expect(rows(page).first()).not.toContainText('None')
  await expect(rows(page).first().getByTestId('price')).toHaveText('-')
})

test('TH: Thai card image, English name, Thai ability text labelled, price "-"', async ({ page }) => {
  await openPokemonSearch(page, 'TH')
  await input(page).fill('SV1S-001')
  await expect(rows(page)).toHaveCount(1)
  await expect(rows(page).first()).toContainText('Cacnea')
  await expect(rows(page).first().getByTestId('price')).toHaveText('-')
  await page.getByRole('button', { name: /^Details / }).click()
  await expect(page.getByRole('dialog').getByTestId('effect')).toContainText('หนามโต้กลับ')
  await expect(page.getByRole('dialog')).toContainText('60') // HP
})

test('unknown set or number → not found', async ({ page }) => {
  await openPokemonSearch(page, 'EN')
  await input(page).fill('XYZ-001')
  await expect(page.locator('main').getByText(/ไม่พบการ์ดรหัส/)).toBeVisible()
  await input(page).fill('SVI-999')
  await expect(page.locator('main').getByText(/ไม่พบการ์ดรหัส/)).toBeVisible()
})
