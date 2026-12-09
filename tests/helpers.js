import { expect } from '@playwright/test'

// Each Playwright test gets a fresh browser context → empty IndexedDB/localStorage.
export async function openApp(page, hash = '') {
  page.on('pageerror', (err) => { throw err })
  await page.goto(`./${hash}`)
  await expect(page.locator('[aria-busy="true"]')).toHaveCount(0)
}

export async function loadDemo(page) {
  await page.goto('./#/settings')
  await page.getByRole('button', { name: 'Load demo data' }).click()
  await expect(page.getByText('3 collections')).toBeVisible()
}

// In-memory fake of the GitHub REST endpoints the app uses.
// Shared by several browser contexts to simulate several devices.
export function fakeGitHub({ isPrivate = true } = {}) {
  const state = { text: null, sha: null, version: 0, puts: 0, beforePut: null }
  const cors = {
    'access-control-allow-origin': '*',
    'access-control-allow-headers': '*',
    'access-control-allow-methods': 'GET, PUT, OPTIONS',
  }
  const json = (route, status, body) => route.fulfill({ status, headers: cors, contentType: 'application/json', body: JSON.stringify(body) })

  async function handler(route) {
    const req = route.request()
    const { pathname } = new URL(req.url())
    if (req.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: cors })
    if (req.headers().authorization !== 'Bearer test-token') return json(route, 401, { message: 'Bad credentials' })

    if (pathname === '/repos/me/tcg-data') {
      return json(route, 200, { private: isPrivate, permissions: { push: true } })
    }
    if (pathname === '/repos/me/tcg-data/contents/data.json') {
      if (req.method() === 'GET') {
        if (!state.text) return json(route, 404, { message: 'Not Found' })
        return json(route, 200, { sha: state.sha, encoding: 'base64', content: Buffer.from(state.text).toString('base64') })
      }
      if (req.method() === 'PUT') {
        if (state.beforePut) {
          const fn = state.beforePut
          state.beforePut = null
          fn(state)
        }
        const body = req.postDataJSON()
        if ((body.sha ?? null) !== state.sha) return json(route, 409, { message: 'data.json does not match sha' })
        state.text = Buffer.from(body.content, 'base64').toString('utf8')
        state.sha = `sha-${++state.version}`
        state.puts++
        return json(route, 200, { content: { sha: state.sha } })
      }
    }
    return json(route, 404, { message: 'Not Found' })
  }

  return {
    state,
    attach: (context) => context.route('https://api.github.com/**', handler),
    data: () => (state.text ? JSON.parse(state.text) : null),
    setData: (d) => {
      state.text = JSON.stringify(d)
      state.sha = `sha-${++state.version}`
    },
  }
}

export async function connectSync(page) {
  await page.goto('./#/settings')
  await page.getByLabel('Owner').fill('me')
  await page.getByLabel('Repository').fill('tcg-data')
  await page.getByLabel('Token').fill('test-token')
  await page.getByRole('button', { name: 'Connect' }).click()
  await expect(page.getByTestId('sync-status')).toHaveText(/Synced/)
}
