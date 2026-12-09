import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { execSync } from 'node:child_process'

function buildId() {
  try {
    return execSync('git rev-parse --short HEAD').toString().trim()
  } catch {
    return 'unknown'
  }
}

// GitHub Pages serves the site at https://<user>.github.io/<repo>/
// so `base` must match the repository name. Change it if you rename the repo,
// or set it to '/' if you later add a custom domain you own.
export default defineConfig({
  base: '/TCG_Portfolio/',
  plugins: [react(), tailwindcss()],
  define: {
    __BUILD__: JSON.stringify(`${buildId()} · ${new Date().toISOString().slice(0, 16).replace('T', ' ')} UTC`),
  },
})
