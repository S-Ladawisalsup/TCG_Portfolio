import { defineConfig, devices } from '@playwright/test'
import { existsSync } from 'node:fs'
import { homedir } from 'node:os'

// Ubuntu 20.04 without sudo: extra libs (libgbm, libxkbcommon, libwayland-server)
// were extracted to this folder. Harmless on machines where it doesn't exist.
const localLibs = `${homedir()}/.cache/ms-playwright/local-libs/root/usr/lib/x86_64-linux-gnu`
const env = existsSync(localLibs)
  ? { ...process.env, LD_LIBRARY_PATH: [localLibs, process.env.LD_LIBRARY_PATH].filter(Boolean).join(':') }
  : undefined

const BASE = 'http://localhost:4173/TCG_Portfolio/'

export default defineConfig({
  testDir: 'tests',
  outputDir: 'test-results',
  reporter: 'list',
  use: {
    baseURL: BASE,
    launchOptions: env ? { env } : {},
    trace: 'retain-on-failure',
  },
  projects: [
    { name: 'mobile', use: { ...devices['Pixel 7'] } },
    { name: 'desktop', use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } } },
  ],
  webServer: {
    command: 'npm run build && npx vite preview --port 4173 --strictPort',
    url: BASE,
    reuseExistingServer: true,
    timeout: 120_000,
  },
})
