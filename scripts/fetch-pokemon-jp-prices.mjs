// Japanese Pokémon card prices from TCGplayer's "Pokemon Japan" category, via tcgcsv.com
// (no CORS there, so GitHub Actions builds this daily). Only main-series sets whose
// TCGplayer abbreviation looks like a set code (SV8, SV1S, M2a, …) — those match TCGdex ids.
//
// Output: public/data/pokemon-jp-prices.json
//   { generatedAt, sets: { "SV8": { "025": { "Normal": 0.24, "Holofoil": 1.5 } } } }
// Reuses the deployed copy if tcgcsv is unavailable.
import { mkdir, writeFile } from 'node:fs/promises'

const BASE = 'https://tcgcsv.com/tcgplayer/85'
const DEPLOYED = 'https://s-ladawisalsup.github.io/TCG_Portfolio/data/pokemon-jp-prices.json'
const OUT = 'public/data/pokemon-jp-prices.json'
const headers = { 'User-Agent': 'tcg-portfolio data build (personal collection app)' }

async function getJson(url, ms = 60_000) {
  const res = await fetch(url, { headers, signal: AbortSignal.timeout(ms) })
  if (!res.ok) throw new Error(`HTTP ${res.status} from ${url}`)
  return res.json()
}

async function build() {
  const groups = (await getJson(`${BASE}/groups`)).results.filter((g) => /^(SV|M|S)\d/i.test(g.abbreviation ?? ''))
  if (groups.length < 20) throw new Error(`Only ${groups.length} groups`)
  const sets = {}
  for (const g of groups) {
    const [products, prices] = await Promise.all([getJson(`${BASE}/${g.groupId}/products`), getJson(`${BASE}/${g.groupId}/prices`)])
    const numberOf = new Map()
    for (const p of products.results) {
      const num = p.extendedData?.find((e) => e.name === 'Number')?.value
      if (num) numberOf.set(p.productId, String(num).split('/')[0].trim().toUpperCase())
    }
    const out = {}
    for (const r of prices.results) {
      const num = numberOf.get(r.productId)
      const price = r.marketPrice ?? r.midPrice
      if (!num || !(price > 0)) continue
      ;(out[num] ??= {})[r.subTypeName] = price
    }
    sets[g.abbreviation.toUpperCase()] = out
    await new Promise((r) => setTimeout(r, 150)) // be gentle
  }
  return { generatedAt: new Date().toISOString(), source: 'tcgcsv.com (TCGplayer Pokemon Japan)', sets }
}

let data
try {
  data = await build()
  console.log(`Pokémon JP prices: ${Object.keys(data.sets).length} sets`)
} catch (e) {
  console.warn(`::warning::Pokémon JP price fetch failed (${e.message}); reusing the deployed copy`)
  try {
    data = await getJson(DEPLOYED, 30_000)
  } catch (e2) {
    console.warn(`::warning::No deployed copy either (${e2.message}); JP prices will show "-"`)
    process.exit(0)
  }
}
await mkdir('public/data', { recursive: true })
await writeFile(OUT, JSON.stringify(data))
console.log(`Wrote ${OUT}`)
