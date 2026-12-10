import { test, expect } from '@playwright/test'
import { openApp, mockCardApis, openOnePieceSearch } from './helpers.js'

// Write raw data straight into IndexedDB, then reload the app
async function seedRaw(page, data) {
  await page.evaluate((d) => new Promise((resolve, reject) => {
    const req = indexedDB.open('tcg-portfolio', 1)
    req.onupgradeneeded = () => req.result.createObjectStore('kv')
    req.onsuccess = () => {
      const tx = req.result.transaction('kv', 'readwrite')
      tx.objectStore('kv').put(d, 'data')
      tx.oncomplete = () => { req.result.close(); resolve() }
      tx.onerror = () => reject(tx.error)
    }
  }), data)
  await page.reload()
}

const T = '2026-12-01T00:00:00.000Z'
const base = { schemaVersion: 1, updatedAt: T, cards: {}, collections: {}, items: {}, history: [] }

test('item whose card info is missing does not crash any page', async ({ page }) => {
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  await openApp(page)
  await seedRaw(page, {
    ...base,
    collections: { c1: { id: 'c1', name: 'Broken', createdAt: T, updatedAt: T } },
    items: { i1: { id: 'i1', collectionId: 'c1', cardId: 'onepiece:EN:OP09-001', qty: 1, addedAt: T, updatedAt: T } },
    history: [{ id: 'h1', type: 'add', cardId: 'onepiece:EN:OP09-001', collectionId: 'c1', collectionName: 'Broken', qty: 1, at: T }],
  })
  for (const hash of ['#/collections', '#/collections/c1', '#/history', '#/search', '#/settings']) {
    await page.goto(`./${hash}`)
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  }
  await page.goto('./#/collections/c1')
  await expect(page.getByText('Unknown card')).toBeVisible()
  expect(errors).toEqual([])
  await expect(page.getByText('Something went wrong')).toHaveCount(0)
})

test('a render crash shows the error screen instead of a blank page', async ({ page }) => {
  await page.goto('./')
  await seedRaw(page, {
    ...base,
    collections: { c1: { id: 'c1', name: 'X', createdAt: T, updatedAt: T } },
    items: { // addedAt is not a string → sorting throws
      i1: { id: 'i1', collectionId: 'c1', cardId: 'x', qty: 1, addedAt: 12345, updatedAt: T },
      i2: { id: 'i2', collectionId: 'c1', cardId: 'y', qty: 1, addedAt: 67890, updatedAt: T },
    },
  })
  await page.goto('./#/collections/c1')
  await page.reload()
  await expect(page.getByText('Something went wrong')).toBeVisible()
  await expect(page.locator('pre')).toContainText('Build:')
  await expect(page.getByRole('button', { name: 'Copy details' })).toBeVisible()
})

test('settings shows the build id', async ({ page }) => {
  await openApp(page, '#/settings')
  await expect(page.getByTestId('build')).toHaveText(/Build [0-9a-f]{7}/)
})

// Newer Chrome returns a Promise from window.scrollTo(). An effect written as
// `useEffect(() => window.scrollTo(0, 0))` then hands React a non-function
// "cleanup", which crashes on the next navigation ("l is not a function").
test('navigation works when scrollTo returns a Promise (Chrome 15x behaviour)', async ({ page }, testInfo) => {
  await page.addInitScript(() => {
    const original = window.scrollTo.bind(window)
    window.scrollTo = (...args) => { original(...args); return Promise.resolve() }
    Element.prototype.scrollTo = function (...args) { return Promise.resolve() }
  })
  await openApp(page)
  const nav = testInfo.project.name === 'mobile' ? page.locator('nav.fixed.bottom-0') : page.locator('aside nav')
  for (const label of ['Search', 'History', 'Collection', 'Search']) {
    await nav.getByRole('link', { name: label }).click()
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(label)
  }
  await expect(page.getByText('Something went wrong')).toHaveCount(0)
})

test('without an exchange rate, prices fall back to USD instead of disappearing', async ({ page, context }) => {
  await mockCardApis(context)
  await openApp(page, '', { fx: false })
  await openOnePieceSearch(page, 'EN')
  await page.getByPlaceholder(/Card code/).fill('OP01-001')
  await expect(page.locator('main ul li').first().getByTestId('price')).toHaveText('$1.58')
})
