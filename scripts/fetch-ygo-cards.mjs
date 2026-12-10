// Build Yu-Gi-Oh! data files from YGOPRODeck (https://ygoprodeck.com/api-guide/).
// YGOPRODeck asks API users to download and store data instead of calling the API per
// request, so GitHub Actions runs this daily + on every deploy and the app reads the
// files from the site itself:
//
//   public/data/ygo/sets.json        { "LOB-EN001": [[passcode, "Ultra Rare", "UR", price|null], …], … }
//   public/data/ygo/names.json       { "blue-eyes white dragon": passcode, … }   (JP/KR lookup)
//   public/data/ygo/text/<NN>.json   { passcode: {name,type,race,attribute,level,atk,def,linkval,scale,desc,pend_desc} }
//                                    sharded by passcode % 64 so one search loads ~20 KB
//
// If the fetch fails, the currently deployed files are reused.
import { mkdir, writeFile } from 'node:fs/promises'

const API = 'https://db.ygoprodeck.com/api/v7/cardinfo.php'
const DEPLOYED = 'https://s-ladawisalsup.github.io/TCG_Portfolio/data/ygo/'
const OUT = 'public/data/ygo/'
export const SHARDS = 64

const ua = { 'User-Agent': 'tcg-portfolio data build (personal collection app)' }

async function fetchJson(url, ms = 120_000) {
  const res = await fetch(url, { headers: ua, signal: AbortSignal.timeout(ms) })
  if (!res.ok) throw new Error(`HTTP ${res.status} from ${url}`)
  return res.json()
}

const priceOf = (p) => {
  const n = Number(p)
  return Number.isFinite(n) && n > 0 ? n : null
}

async function build() {
  const { data } = await fetchJson(API)
  if (!Array.isArray(data) || data.length < 10_000) throw new Error(`Unexpected response (${data?.length ?? 'no'} cards)`)
  const sets = {}
  const names = {}
  const shards = Array.from({ length: SHARDS }, () => ({}))
  for (const c of data) {
    names[c.name.toLowerCase()] = c.id
    shards[c.id % SHARDS][c.id] = {
      name: c.name, type: c.type, race: c.race ?? null, attribute: c.attribute ?? null,
      level: c.level ?? null, atk: c.atk ?? null, def: c.def ?? null, linkval: c.linkval ?? null,
      scale: c.scale ?? null, desc: c.desc ?? '', pend_desc: c.pend_desc ?? null,
    }
    for (const s of c.card_sets ?? []) {
      const code = String(s.set_code).trim().toUpperCase()
      const rarityCode = String(s.set_rarity_code ?? '').replace(/[()]/g, '')
      const list = (sets[code] ??= [])
      if (!list.some(([id, r]) => id === c.id && r === s.set_rarity)) list.push([c.id, s.set_rarity, rarityCode, priceOf(s.set_price)])
    }
  }
  return { sets, names, shards, generatedAt: new Date().toISOString(), cards: data.length }
}

async function write(files) {
  await mkdir(`${OUT}text`, { recursive: true })
  for (const [path, value] of Object.entries(files)) await writeFile(OUT + path, JSON.stringify(value))
}

try {
  const b = await build()
  const files = {
    'sets.json': { generatedAt: b.generatedAt, sets: b.sets },
    'names.json': b.names,
  }
  b.shards.forEach((s, i) => { files[`text/${String(i).padStart(2, '0')}.json`] = s })
  await write(files)
  console.log(`YGO: ${b.cards} cards, ${Object.keys(b.sets).length} set codes → ${OUT}`)
} catch (e) {
  console.warn(`::warning::YGOPRODeck fetch failed (${e.message}); reusing the deployed copy`)
  try {
    const files = { 'sets.json': await fetchJson(DEPLOYED + 'sets.json', 60_000), 'names.json': await fetchJson(DEPLOYED + 'names.json', 60_000) }
    for (let i = 0; i < SHARDS; i++) {
      const p = `text/${String(i).padStart(2, '0')}.json`
      files[p] = await fetchJson(DEPLOYED + p, 30_000)
    }
    await write(files)
    console.log(`Reused deployed YGO data from ${files['sets.json'].generatedAt}`)
  } catch (e2) {
    console.warn(`::warning::No deployed YGO copy either (${e2.message}); Yu-Gi-Oh! search will be unavailable`)
  }
}
