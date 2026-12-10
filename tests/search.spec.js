import { test, expect } from '@playwright/test'
import { openApp, mockCardApis, openOnePieceSearch } from './helpers.js'

test.beforeEach(async ({ page, context }) => {
  await mockCardApis(context)
  await openApp(page)
})

const rows = (page) => page.locator('main ul li')

test('English: exact code → all versions, English text, EN images, THB prices or "-"', async ({ page }) => {
  await openOnePieceSearch(page, 'EN')
  await page.getByPlaceholder(/Card code/).fill('op01-001')
  await expect(rows(page)).toHaveCount(3)
  await expect(page.getByTestId('search-status')).toContainText('3 versions')

  await expect(rows(page).nth(0)).toContainText('Normal')
  await expect(rows(page).nth(0)).toContainText('Roronoa Zoro')
  await expect(rows(page).nth(0).getByTestId('price')).toHaveText('฿53.72')
  await expect(rows(page).nth(1).getByTestId('price')).toHaveText('฿21,899')
  await expect(rows(page).nth(2).getByTestId('price')).toHaveText('-') // no price for _p2
  await expect(rows(page).nth(0).locator('img')).toHaveAttribute('src', /weserv.*en\.onepiece-cardgame\.com.*OP01-001\.png/)
})

test('Japanese: same code → JP versions + JP images, but English text and price "-"', async ({ page }) => {
  await openOnePieceSearch(page, 'JP')
  await page.getByPlaceholder(/Card code/).fill('OP01-001')
  await expect(rows(page)).toHaveCount(4)
  for (let i = 0; i < 4; i++) {
    await expect(rows(page).nth(i)).toContainText('Roronoa Zoro') // English name, not ロロノア・ゾロ
    await expect(rows(page).nth(i).getByTestId('price')).toHaveText('-')
  }
  await expect(rows(page).nth(3)).toContainText('Parallel 3')
  await expect(rows(page).nth(0).locator('img')).toHaveAttribute('src', /weserv.*www\.onepiece-cardgame\.com.*OP01-001\.png/)
  await expect(page.locator('main').getByText('ロロノア・ゾロ')).toHaveCount(0)
})

test('exact match only: partial code finds nothing', async ({ page }) => {
  await openOnePieceSearch(page, 'EN')
  for (const q of ['OP01', 'OP01-00', 'Zoro']) {
    await page.getByPlaceholder(/Card code/).fill(q)
    await expect(page.locator('main').getByText(/ไม่พบการ์ดรหัส/)).toBeVisible()
    await expect(rows(page)).toHaveCount(0)
  }
  await page.getByPlaceholder(/Card code/).fill('OP01-001_p1') // a specific version also works
  await expect(rows(page)).toHaveCount(1)
})

test('detail sheet shows English effect text and price', async ({ page }) => {
  await openOnePieceSearch(page, 'EN')
  await page.getByPlaceholder(/Card code/).fill('OP01-001')
  await expect(rows(page).nth(1).getByTestId('price')).toHaveText('฿21,899')
  await page.getByRole('button', { name: 'Details OP01-001_p1' }).click()
  const dialog = page.getByRole('dialog')
  await expect(dialog.getByTestId('effect')).toContainText('All of your Characters gain +1000 power')
  await expect(dialog.getByTestId('detail-price')).toHaveText('฿21,899')
  await expect(dialog).toContainText('Supernovas / Straw Hat Crew')
  await dialog.getByRole('button', { name: 'Add to collection' }).click()
  await expect(page.getByRole('dialog', { name: 'Add to collection' })).toBeVisible()
})

test('JP-only card (not released in English) shows its Japanese name with a note', async ({ page }) => {
  await openOnePieceSearch(page, 'JP')
  await page.getByPlaceholder(/Card code/).fill('P-038')
  await expect(rows(page)).toHaveCount(1)
  await expect(rows(page).first()).toContainText('ジュエリー・ボニー')
  await expect(rows(page).first()).toContainText('Not released in English yet')
})

test('card list download failure shows an error with retry', async ({ page, context }) => {
  await context.unroute('https://raw.githubusercontent.com/buhbbl/punk-records/**')
  await context.route('https://raw.githubusercontent.com/buhbbl/punk-records/**', (r) => r.fulfill({ status: 503, body: 'down' }))
  await openOnePieceSearch(page, 'EN')
  await expect(page.getByRole('alert')).toContainText('Could not download the card list')
  await expect(page.getByRole('button', { name: 'Try again' })).toBeVisible()
})

test('other games are marked as coming soon', async ({ page }) => {
  await page.goto('./#/search')
  await page.getByRole('button', { name: /Vanguard/ }).click()
  await page.getByRole('button', { name: 'EN', exact: true }).click()
  await expect(page.getByText('Vanguard — coming soon')).toBeVisible()
})

test('game tiles have artwork backgrounds', async ({ page }) => {
  await page.goto('./#/search')
  const tiles = page.locator('main button:has(img)')
  await expect(tiles).toHaveCount(5)
  await expect(page.getByRole('button', { name: /One Piece/ }).locator('img')).toHaveAttribute('src', /anilist.*\/21-/)
  await expect(page.getByRole('button', { name: /Lorcana/ }).locator('img')).toHaveAttribute('src', /Steamboat_Willie/)
})

test('language buttons show code + flag, full name on hover', async ({ page }) => {
  await page.goto('./#/search')
  await page.getByRole('button', { name: /Vanguard/ }).click()
  for (const [code, name] of [['EN', 'English'], ['JP', '日本語'], ['TH', 'ไทย']]) {
    const btn = page.getByRole('button', { name: code, exact: true })
    await expect(btn).toHaveAttribute('title', name)
    await expect(btn.locator('svg')).toHaveCount(1)
  }
  await page.getByRole('button', { name: 'JP', exact: true }).click()
  await expect(page.getByText('Language').locator('..')).toContainText('JP')
})

test('EN uses the US flag', async ({ page }) => {
  await page.goto('./#/search')
  await page.getByRole('button', { name: /One Piece/ }).click()
  await expect(page.getByRole('button', { name: 'EN', exact: true }).locator('svg rect[fill="#B22234"]').first()).toBeAttached()
})

test('shows the exchange rate used', async ({ page }) => {
  await openOnePieceSearch(page, 'EN')
  await page.getByPlaceholder(/Card code/).fill('OP01-001')
  await expect(page.getByTestId('fx-rate')).toContainText('1 USD = ฿34.00')
})

test('Chinese (CN): versions + images from the CN list, English text, price "-"', async ({ page }) => {
  await openOnePieceSearch(page, 'CN')
  await page.getByPlaceholder(/Card code/).fill('op01-001')
  await expect(rows(page)).toHaveCount(3)
  await expect(rows(page).nth(0)).toContainText('OPC-01')
  await expect(rows(page).nth(1)).toContainText('OPC-01 · P')
  await expect(rows(page).nth(2)).toContainText('Limited · SP')
  for (let i = 0; i < 3; i++) {
    await expect(rows(page).nth(i)).toContainText('Roronoa Zoro')
    await expect(rows(page).nth(i).getByTestId('price')).toHaveText('-')
  }
  await expect(rows(page).nth(1).locator('img')).toHaveAttribute('src', /weserv.*source\.windoent\.com.*OP01-001P\.png/)
  await expect(page.getByTestId('cn-date')).toContainText('2026-12-10')

  // detail still shows English effect text
  await page.getByRole('button', { name: 'Details cn1573' }).click()
  await expect(page.getByRole('dialog').getByTestId('effect')).toContainText('All of your Characters gain +1000 power')
})

test('CN data missing shows an error', async ({ page, context }) => {
  await context.route('**/data/onepiece-cn.json', (r) => r.fulfill({ status: 404, body: 'nope' }))
  await openOnePieceSearch(page, 'CN')
  await expect(page.getByRole('alert')).toContainText('Chinese card list is not available')
})

test('adding a CN version keeps it separate from the JP/EN versions', async ({ page }) => {
  await page.goto('./#/collections')
  await page.getByRole('button', { name: 'New collection' }).click()
  await page.getByPlaceholder('Collection name').fill('CN Binder')
  await page.getByRole('button', { name: 'Create', exact: true }).click()
  await openOnePieceSearch(page, 'CN')
  await page.getByPlaceholder(/Card code/).fill('OP01-001')
  await page.getByRole('button', { name: 'Add cn2181' }).click()
  await page.getByRole('dialog').getByRole('button', { name: /CN Binder/ }).click()
  await page.goto('./#/collections')
  await page.locator('main').getByRole('link', { name: /CN Binder/ }).click()
  await expect(page.locator('main').getByText('Limited · SP')).toBeVisible()
})

test('One Piece detail: marketplace links (eBay sold per grade, SNKRDUNK, PriceCharting) open in a new tab', async ({ page }) => {
  await openOnePieceSearch(page, 'EN')
  await page.getByPlaceholder(/Card code/).fill('OP01-001')
  await page.getByRole('button', { name: 'Details OP01-001_p1' }).click()
  const links = page.getByRole('dialog').getByTestId('market-links')
  const href = (name) => links.getByRole('link', { name, exact: true }).getAttribute('href')

  const psa10 = await href('PSA 10')
  expect(psa10).toContain('ebay.com/sch/i.html')
  expect(psa10).toContain('LH_Sold=1')
  expect(decodeURIComponent(psa10)).toContain('OP01-001 Parallel PSA 10')
  expect(decodeURIComponent(await href('Raw'))).toContain('-PSA -BGS -CGC')
  expect(decodeURIComponent(await href('PSA 9'))).toContain('PSA 9')
  expect(await href('SNKRDUNK')).toContain('snkrdunk.com/en/search/result?keyword=OP01-001')
  expect(await href('PriceCharting')).toContain('pricecharting.com/search-products')
  await expect(links.getByRole('link').first()).toHaveAttribute('target', '_blank')
  await expect(links.getByRole('link').first()).toHaveAttribute('rel', /noopener/)
})

test('JP One Piece: links search for the Japanese card and use SNKRDUNK Japan', async ({ page }) => {
  await openOnePieceSearch(page, 'JP')
  await page.getByPlaceholder(/Card code/).fill('OP01-001')
  await page.getByRole('button', { name: 'Details OP01-001' }).first().click()
  const links = page.getByRole('dialog').getByTestId('market-links')
  expect(decodeURIComponent(await links.getByRole('link', { name: 'PSA 10' }).getAttribute('href'))).toContain('OP01-001 Japanese PSA 10')
  expect(await links.getByRole('link', { name: 'SNKRDUNK (JP)' }).getAttribute('href')).toContain('snkrdunk.com/search?keyword=OP01-001')
})

test('market links also appear for One Piece cards in a collection', async ({ page }) => {
  await page.goto('./#/collections')
  await page.getByRole('button', { name: 'New collection' }).click()
  await page.getByPlaceholder('Collection name').fill('Links')
  await page.getByRole('button', { name: 'Create', exact: true }).click()
  await openOnePieceSearch(page, 'EN')
  await page.getByPlaceholder(/Card code/).fill('OP01-001')
  await page.getByRole('button', { name: 'Add OP01-001', exact: true }).click()
  await page.getByRole('dialog').getByRole('button', { name: /Links/ }).click()
  await page.goto('./#/collections')
  await page.locator('main').getByRole('link', { name: /Links/ }).click()
  await page.locator('main ul button').first().click()
  await expect(page.getByRole('dialog').getByTestId('market-links')).toBeVisible()
})
