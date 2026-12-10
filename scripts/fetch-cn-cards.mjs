// Fetch the Simplified Chinese One Piece card list (official CN site, onepiece-cardgame.cn)
// and write a slim index to public/data/onepiece-cn.json, served with the site.
//
// The CN API has no CORS headers, so browsers can't call it directly — this runs in
// GitHub Actions (daily + on every deploy) instead. If the fetch fails, the copy that is
// currently deployed is reused so a temporary outage never wipes the data.
//
// Output: { generatedAt, source, imgBase, cards: { "OP01-001": [[id, number, set, img], …] } }
//   id: CN site id (stable) · number: e.g. "OP01-001P" · set: e.g. "OPC-01" · img: path under imgBase
import { mkdir, writeFile } from 'node:fs/promises'

const API = 'https://webadmin.windoent.com/front/op-public/cardList/cardlist/weblist?limit=10000&page=1'
const DEPLOYED = 'https://s-ladawisalsup.github.io/TCG_Portfolio/data/onepiece-cn.json'
const OUT = 'public/data/onepiece-cn.json'
const IMG_BASE = 'https://source.windoent.com/OnePiecePc/Picture/'

const SET_NAMES = { 宣传卡: 'Promo', 限定商品收录卡牌: 'Limited', 对战进阶套组2025: 'Battle Set 2025', 豪华训练套装: 'Deluxe Training Set' }

function setCode(offerType = '') {
  const m = offerType.match(/【([^】]+)】/)
  return m ? m[1].trim() : SET_NAMES[offerType.trim()] ?? offerType.trim()
}

async function fetchJson(url, ms = 90_000) {
  const res = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0 (tcg-portfolio data build)' }, signal: AbortSignal.timeout(ms) })
  if (!res.ok) throw new Error(`HTTP ${res.status} from ${url}`)
  return res.json()
}

async function build() {
  const body = await fetchJson(API)
  const list = body?.page?.list
  if (!Array.isArray(list) || list.length < 1000) throw new Error(`Unexpected response (${list?.length ?? 'no'} cards)`)
  const cards = {}
  for (const c of [...list].sort((a, b) => a.id - b.id)) {
    const code = String(c.cardNumber).match(/^([A-Z]+\d*-\d+)/)?.[1]
    if (!code || !c.cardImg) continue
    const img = c.cardImg.startsWith(IMG_BASE) ? c.cardImg.slice(IMG_BASE.length) : c.cardImg
    ;(cards[code] ??= []).push([c.id, c.cardNumber, setCode(c.cardOfferType), img])
  }
  return { generatedAt: new Date().toISOString(), source: 'onepiece-cardgame.cn', imgBase: IMG_BASE, cards }
}

let data
try {
  data = await build()
  console.log(`CN cards: ${Object.keys(data.cards).length} codes, ${Object.values(data.cards).flat().length} versions`)
} catch (e) {
  console.warn(`::warning::CN card fetch failed (${e.message}); reusing the deployed copy`)
  try {
    data = await fetchJson(DEPLOYED, 30_000)
    console.log(`Reused deployed CN data from ${data.generatedAt}`)
  } catch (e2) {
    console.warn(`::warning::No deployed copy either (${e2.message}); CN search will be unavailable`)
    process.exit(0) // don't fail the deploy
  }
}
await mkdir('public/data', { recursive: true })
await writeFile(OUT, JSON.stringify(data))
console.log(`Wrote ${OUT}`)
