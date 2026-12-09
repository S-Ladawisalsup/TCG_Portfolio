import { test, expect } from '@playwright/test'
import { openApp, loadDemo } from './helpers.js'

const isMobile = (testInfo) => testInfo.project.name === 'mobile'

test('starts empty, offers create and sync', async ({ page }) => {
  await openApp(page)
  await expect(page.getByText('No collections yet')).toBeVisible()
  await expect(page.getByRole('link', { name: 'Connect sync / import' })).toBeVisible()
})

test('navigation shows the right menu for the screen size', async ({ page }, testInfo) => {
  await openApp(page)
  const bottom = page.locator('nav.fixed.bottom-0')
  const sidebar = page.locator('aside')
  if (isMobile(testInfo)) {
    await expect(bottom).toBeVisible()
    await expect(sidebar).toBeHidden()
  } else {
    await expect(sidebar).toBeVisible()
    await expect(bottom).toBeHidden()
  }
  const nav = isMobile(testInfo) ? bottom : sidebar.locator('nav')
  for (const label of ['Search', 'History', 'Collection']) {
    await nav.getByRole('link', { name: label }).click()
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(label)
  }
  await page.getByRole('link', { name: /Settings/ }).first().click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Settings')
})

test('no horizontal scroll on any page', async ({ page }) => {
  await openApp(page)
  await loadDemo(page)
  for (const hash of ['#/collections', '#/collections/demo-main', '#/search', '#/history', '#/settings']) {
    await page.goto(`./${hash}`)
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
    expect(overflow, `overflow on ${hash}`).toBeLessThanOrEqual(0)
  }
})

test('create collection → search → add twice → qty 2 in collection and history', async ({ page }) => {
  await openApp(page)
  await page.getByRole('button', { name: 'New collection' }).click()
  await page.getByPlaceholder('Collection name').fill('Test Binder')
  await page.getByRole('button', { name: 'Create', exact: true }).click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Test Binder')

  await page.goto('./#/search')
  await page.getByRole('button', { name: 'One Piece' }).click()
  await page.getByRole('button', { name: /English/ }).click()
  await page.getByPlaceholder(/Card code/).fill('op02')
  await expect(page.getByText('6 results')).toBeVisible()
  for (let i = 0; i < 2; i++) {
    await page.getByRole('button', { name: 'Add OP02-003' }).click()
    await page.getByRole('dialog').getByRole('button', { name: /Test Binder/ }).click()
    await expect(page.getByRole('status')).toContainText('Added to Test Binder')
  }

  await page.goto('./#/collections')
  await expect(page.locator('main').getByRole('link', { name: /Test Binder/ })).toContainText('2 cards')
  await page.locator('main').getByRole('link', { name: /Test Binder/ }).click()
  await expect(page.getByRole('button', { name: 'OP02-003 ×2' })).toBeVisible()

  await page.goto('./#/history')
  await expect(page.locator('main li')).toHaveCount(2)
  await expect(page.locator('main li').first()).toContainText('Added to Test Binder')
})

test('quantity stepper and remove are logged in history', async ({ page }) => {
  await openApp(page)
  await loadDemo(page)
  await page.goto('./#/collections/demo-main')
  await page.getByRole('button', { name: 'OP01-016 ×2' }).click()
  await page.getByRole('button', { name: 'Decrease quantity' }).click()
  await expect(page.getByRole('dialog').getByText('1', { exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Remove from collection' }).click()
  await expect(page.getByText('OP01-016')).toHaveCount(0)

  await page.goto('./#/history')
  await page.getByRole('button', { name: /Removed/ }).click()
  const rows = page.locator('main li')
  await expect(rows.first()).toContainText('OP01-016')
  await expect(rows.first()).toContainText('Removed from Main Binder')
  await expect(rows.nth(1)).toContainText('OP01-016')
})

test('data survives reload (IndexedDB)', async ({ page }) => {
  await openApp(page)
  await loadDemo(page)
  await page.goto('./#/collections/demo-wish')
  await page.getByRole('button', { name: 'Delete collection' }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Delete' }).click()
  await page.reload()
  await expect(page.locator('main').getByRole('link', { name: /Main Binder/ })).toBeVisible()
  await expect(page.getByRole('link', { name: /Wishlist/ })).toHaveCount(0)
})

test('export → clear → import restores data', async ({ page }) => {
  await openApp(page)
  await loadDemo(page)
  await page.goto('./#/settings')
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: 'Export JSON' }).click(),
  ])
  const file = await download.path()

  await page.getByRole('button', { name: 'Clear this device' }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Clear' }).click()
  await expect(page.getByText('0 collections')).toBeVisible()

  await page.getByTestId('import-file').setInputFiles(file)
  await expect(page.getByText('3 collections')).toBeVisible()
})
