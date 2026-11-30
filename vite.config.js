import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// Served from the custom domain root (https://besun-card.com/), so base is '/'.
// If you remove the custom domain and go back to https://<user>.github.io/<repo>/,
// change this to '/TCG_Portfolio/'.
export default defineConfig({
  base: '/',
  plugins: [react(), tailwindcss()],
})
