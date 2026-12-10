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

## Data storage & sync

- Data lives in **IndexedDB** on each device (works offline).
- **Sync (optional):** Settings → *Sync with GitHub* stores everything in one JSON file
  in a **private** repo you own, so every device sees the same data. No backend.
  - Create a private repo (e.g. `tcg-data`) and a **fine-grained token** limited to that
    repo with *Contents: Read and write*. Enter it on each device; it stays in that
    device's browser only.
  - Edits push ~1.5 s after the last change; the app pulls on start, on focus and when
    back online. Concurrent writes are detected (file `sha`) and merged by record id,
    with deletes kept as tombstones.
- **Backup:** Export/Import JSON in Settings (import merges, never overwrites).
- Schema: see the header comment in `src/data/schema.js`.

## Card data (One Piece)

| What | Source | Notes |
|---|---|---|
| Card list + English text | [punk-records](https://github.com/buhbbl/punk-records) (raw.githubusercontent.com) | Daily scrape of the official site. Index cached in IndexedDB for 24 h |
| Card images (EN / JP) | Official site, via [images.weserv.nl](https://images.weserv.nl) | Official site blocks cross-site images (`CORP: same-site`); weserv proxies + resizes |
| CN versions + images | [onepiece-cardgame.cn](https://www.onepiece-cardgame.cn/) (Simplified Chinese) | Its API has no CORS, so `npm run fetch:cn` (GitHub Actions: daily + every deploy) writes `public/data/onepiece-cn.json`; reuses the deployed copy if the fetch fails. Locally run `npm run fetch:cn` once |
| Prices (EN, USD) | [optcgapi.com](https://optcgapi.com) | TCGplayer market price; JP prices not available yet (`-`) |
| USD → THB | [open.er-api.com](https://open.er-api.com) (fallback [frankfurter.dev](https://frankfurter.dev)) | All prices are **displayed in THB**; stored in their source currency. Rate cached 12 h; falls back to USD if no rate |
| Game-picker art | [AniList](https://anilist.co) anime banners; Lorcana: *Steamboat Willie* (1928, public domain) via Wikimedia Commons | Artwork © its owners |

## Card data (Yu-Gi-Oh!)

| What | Source | Notes |
|---|---|---|
| EN set codes, rarities, English text, prices | [YGOPRODeck](https://ygoprodeck.com/api-guide/) | They ask users to store data locally → `npm run fetch:ygo` (GitHub Actions daily + every deploy) writes `public/data/ygo/` (sets index ~400 KB gz, text in 64 shards). Missing per-printing prices are looked up live, once per search |
| JP / KR set codes → card | [Yugipedia](https://yugipedia.com/wiki/Help:API) | Each set number redirects to its card page |
| Card scans (EN / JP / KR) | Yugipedia *Card Gallery* | Exact printing; one version per rarity; resized via weserv. All Yugipedia answers cached 30 days in IndexedDB |

Yu-Gi-Oh! codes differ per language — type the code printed on the card (`LOB-EN001`, `SD5-JP001`, `SD5-KR001`). Locally run `npm run fetch:data` once.

## Card data (Lorcana)

| What | Source | Notes |
|---|---|---|
| Card data, English text, EN images, prices | [Lorcast](https://lorcast.com) | Exact `set-number` (e.g. `1-115`, `P1-1`); versions Normal / Foil from which TCGplayer prices exist. Answers cached 12 h |
| JP images | Takara Tomy card images | URL built from the English data: `{NNN}_DLCS{set}_{Name}_{Version}_JA.png` — verified for sets 11+ (57/58). Sets 1–10 use an unknown naming → "no JP image". JP prices: none |

## Card data (Pokémon)

| What | Source | Notes |
|---|---|---|
| Cards + images (EN / JP / TH) | [TCGdex](https://tcgdex.dev) | Exact `SET-NUMBER` as printed: EN uses the set abbreviation (`SVI-025`, resolved via TCGdex's abbreviation filter), JP/TH the set code (`SV8-025`). Versions from TCGdex variants (Normal / Reverse Holo / Holo / 1st Edition) |
| English text | EN card itself; JP/TH: English **Pokémon name** from the Pokédex number | TCGdex has no English translation of Asian sets (numbering differs), so JP/TH attack text stays in the card's language, labelled |
| EN prices | TCGplayer via TCGdex | |
| JP prices | TCGplayer *Pokemon Japan* via [tcgcsv](https://tcgcsv.com) | No CORS → `npm run fetch:pkm` (GitHub Actions daily + every deploy) writes `public/data/pokemon-jp-prices.json` |
| TH prices / CN | — | No source yet (CN: no suitable Simplified-Chinese database) |

Search is **exact match** on the card code (`OP01-001`, or one version: `OP01-001_p1`).
Text is always English; the language choice only changes the image and price.

## Testing & screenshots (Playwright)

```bash
npm test             # e2e tests on mobile (Pixel 7) + desktop (1440px); card APIs are faked
npm run screenshots  # PNGs of every page at mobile/tablet/desktop → screenshots/
```

First time on a new machine: `npx playwright install chromium`.
Playwright is pinned to 1.49 because newer versions don't support Ubuntu 20.04.
On a machine without sudo, the missing libraries (libgbm1, libxkbcommon0,
libwayland-server0) can be extracted with `apt-get download` + `dpkg-deb -x` into
`~/.cache/ms-playwright/local-libs/root` — the config picks them up automatically.
