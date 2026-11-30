# TCG_Portfolio

Mobile-first template: **React + Vite + Tailwind CSS v4**, deployed to **GitHub Pages** via GitHub Actions.

## Development

```bash
npm install
npm run dev        # http://localhost:5173/TCG_Portfolio/
npm run dev -- --host   # open on your phone over the same Wi-Fi
npm run build      # output -> dist/
npm run preview
```

## Deploy to GitHub Pages

1. On GitHub: **Settings → Pages → Build and deployment → Source: GitHub Actions**
2. Push to `master` — the workflow in `.github/workflows/deploy.yml` builds and deploys.
3. Site: https://s-ladawisalsup.github.io/TCG_Portfolio/

If you rename the repo or add a custom domain you own, update `base` in `vite.config.js`.

## Layout

- **Mobile (< 768px):** sticky header + fixed bottom navigation, 2-column grid
- **Tablet (≥ 640px):** 3-column grid
- **Desktop (≥ 768px):** nav moves into the header, 4-column grid at ≥ 1024px
- Safe-area insets (`pt-safe`, `pb-safe`) for iPhone notch / home indicator
- Automatic dark mode via `prefers-color-scheme`
