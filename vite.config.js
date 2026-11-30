import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// GitHub Pages serves the site at https://<user>.github.io/<repo>/
// so `base` must match the repository name. Change it if you rename the repo
// (or set it to '/' when using a custom domain / <user>.github.io repo).
export default defineConfig({
  base: '/TCG_Portfolio/',
  plugins: [react(), tailwindcss()],
})
