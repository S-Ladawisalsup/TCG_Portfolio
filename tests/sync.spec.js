import { test, expect } from '@playwright/test'
import { openApp, loadDemo, fakeGitHub, connectSync } from './helpers.js'

// Sync runs against an in-memory fake of api.github.com (see helpers.js)
test.beforeEach(({}, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop', 'sync logic is viewport-independent')
})

test('rejects a public repository', async ({ page, context }) => {
  fakeGitHub({ isPrivate: false }).attach(context)
  await openApp(page, '#/settings')
  await page.getByLabel('Owner').fill('me')
  await page.getByLabel('Repository').fill('tcg-data')
  await page.getByLabel('Token').fill('test-token')
  await page.getByRole('button', { name: 'Connect' }).click()
  await expect(page.getByRole('alert')).toContainText('public')
})

test('rejects a bad token', async ({ page, context }) => {
  fakeGitHub().attach(context)
  await openApp(page, '#/settings')
  await page.getByLabel('Owner').fill('me')
  await page.getByLabel('Repository').fill('tcg-data')
  await page.getByLabel('Token').fill('wrong')
  await page.getByRole('button', { name: 'Connect' }).click()
  await expect(page.getByRole('alert')).toContainText('invalid or expired')
})

test('connect creates data.json, later edits are pushed', async ({ page, context }) => {
  const gh = fakeGitHub()
  gh.attach(context)
  await openApp(page)
  await loadDemo(page)
  await connectSync(page)
  expect(gh.data().schemaVersion).toBe(1)
  expect(Object.keys(gh.data().collections)).toHaveLength(3)

  await page.goto('./#/collections')
  await page.getByRole('button', { name: 'New collection' }).click()
  await page.getByPlaceholder('Collection name').fill('Pushed')
  await page.getByRole('button', { name: 'Create', exact: true }).click()
  await expect.poll(() => Object.values(gh.data().collections).map((c) => c.name), { timeout: 8000 }).toContain('Pushed')
})

test('second device sees the same data, and deletes propagate back', async ({ browser }) => {
  const gh = fakeGitHub()
  const ctxA = await browser.newContext()
  const ctxB = await browser.newContext()
  gh.attach(ctxA)
  gh.attach(ctxB)
  const a = await ctxA.newPage()
  const b = await ctxB.newPage()

  await openApp(a)
  await loadDemo(a)
  await connectSync(a)

  await openApp(b)
  await connectSync(b)
  await b.goto('./#/collections')
  await expect(b.locator('main').getByRole('link', { name: /Main Binder/ })).toBeVisible()

  // B deletes a collection → A sees it gone after a manual sync
  await b.goto('./#/collections/demo-wish')
  await b.getByRole('button', { name: 'Delete collection' }).click()
  await b.getByRole('dialog').getByRole('button', { name: 'Delete' }).click()
  await expect.poll(() => gh.data().collections['demo-wish'].deleted, { timeout: 8000 }).toBe(true)

  await a.goto('./#/settings')
  await a.getByRole('button', { name: 'Sync now' }).click()
  await expect(a.getByTestId('sync-status')).toHaveText(/Synced/)
  await a.goto('./#/collections')
  await expect(a.locator('main').getByRole('link', { name: /Wishlist/ })).toHaveCount(0)

  await ctxA.close()
  await ctxB.close()
})

test('concurrent write: conflict is merged, nothing lost', async ({ page, context }) => {
  const gh = fakeGitHub()
  gh.attach(context)
  await openApp(page)
  await connectSync(page)

  // Another device writes a collection right before our next push
  gh.state.beforePut = (s) => {
    const other = JSON.parse(s.text)
    other.collections['other'] = { id: 'other', name: 'From other device', createdAt: '2026-01-01T00:00:00.000Z', updatedAt: '2026-01-01T00:00:00.000Z' }
    s.text = JSON.stringify(other)
    s.sha = `sha-${++s.version}`
  }

  await page.goto('./#/collections')
  await page.getByRole('button', { name: 'New collection' }).click()
  await page.getByPlaceholder('Collection name').fill('Mine')
  await page.getByRole('button', { name: 'Create', exact: true }).click()

  await expect.poll(() => Object.values(gh.data().collections).map((c) => c.name).sort(), { timeout: 8000 })
    .toEqual(['From other device', 'Mine'])
  await page.goto('./#/collections')
  await expect(page.locator('main').getByRole('link', { name: /From other device/ })).toBeVisible()
})
