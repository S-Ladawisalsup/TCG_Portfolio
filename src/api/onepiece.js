// One Piece TCG card lookup.
//
// Card data:  punk-records (https://github.com/buhbbl/punk-records) — daily scrape of the
//             official site, served from raw.githubusercontent.com (CORS-enabled).
//             Text always comes from the ENGLISH data; the selected language only decides
//             which card image (and price) is shown.
//             CN (Simplified Chinese) has its own versions/images: public/data/onepiece-cn.json,
//             built daily by GitHub Actions from onepiece-cardgame.cn (no CORS there).
// Prices:     optcgapi.com (TCGplayer market price, USD) — English cards only for now.
//
// Card data © Eiichiro Oda/Shueisha, Toei Animation, Bandai Namco Entertainment Inc.
import { idbGet, idbSet } from '../data/db.js'

const RAW = 'https://raw.githubusercontent.com/buhbbl/punk-records/main'
const PRICE_API = 'https://optcgapi.com/api'
const LANG_DIR = { EN: 'english', JP: 'japanese' }
const INDEX_TTL = 24 * 3600_000
const PRICE_TTL = 10 * 60_000

export const RARITY = {
  Leader: 'L', Common: 'C', Uncommon: 'UC', Rare: 'R', SuperRare: 'SR',
  SecretRare: 'SEC', Special: 'SP', TreasureRare: 'TR', Promo: 'P',
}

// ---------- index (id → card summary), cached in IndexedDB ----------
const indexPromises = {}

export function loadIndex(lang) {
  if (lang === 'CN') return loadCnIndex()
  indexPromises[lang] ??= (async () => {
    const key = `op-index:${lang}`
    let cached = null
    try {
      cached = await idbGet(key)
    } catch {
      /* no IndexedDB */
    }
    if (cached && Date.now() - cached.fetchedAt < INDEX_TTL) return withCodes(cached.index)
    try {
      const res = await fetch(`${RAW}/${LANG_DIR[lang]}/index/cards_by_id.json`)
      if (!res.ok) throw new Error(`Could not download the card list (HTTP ${res.status})`)
      const index = await res.json()
      idbSet(key, { fetchedAt: Date.now(), index }).catch(() => {})
      return withCodes(index)
    } catch (e) {
      if (cached) return withCodes(cached.index) // stale is better than nothing
      throw e instanceof TypeError ? new Error('Could not download the card list (offline?)') : e
    }
  })()
  indexPromises[lang].catch(() => delete indexPromises[lang])
  return indexPromises[lang]
}

// ---------- CN index (same-origin JSON built by GitHub Actions) ----------
let cnPromise = null

function loadCnIndex() {
  cnPromise ??= fetch(`${import.meta.env.BASE_URL}data/onepiece-cn.json`)
    .then((r) => {
      if (!r.ok) throw new Error(`Chinese card list is not available (HTTP ${r.status})`)
      return r.json()
    })
    .then((d) => {
      const byCode = new Map(Object.entries(d.cards))
      return { cn: true, byCode, imgBase: d.imgBase, generatedAt: d.generatedAt }
    })
    .catch((e) => {
      cnPromise = null
      throw e instanceof TypeError ? new Error('Could not download the Chinese card list (offline?)') : e
    })
  return cnPromise
}

// "OPC-05" + "1697799658854OP05-119SP.png" → "OPC-05 · SP"
function cnVariantLabel(code, set, img) {
  const file = img.split('/').pop().replace(/\.\w+$/, '').replace(/^\d+/, '')
  const rest = file.startsWith(code) ? file.slice(code.length).replace(/^[_-]/, '') : ''
  return rest ? `${set} · ${rest}` : set
}

export async function cnDataDate() {
  try {
    return (await loadCnIndex()).generatedAt
  } catch {
    return null
  }
}

// Group variant ids under their base code: OP01-001 → [OP01-001, OP01-001_p1, …]
function withCodes(index) {
  const byCode = new Map()
  for (const id of Object.keys(index)) {
    const code = id.split('_')[0]
    if (!byCode.has(code)) byCode.set(code, [])
    byCode.get(code).push(id)
  }
  for (const ids of byCode.values()) ids.sort(variantOrder)
  return { index, byCode }
}

function variantRank(id) {
  const m = id.match(/_([a-z])(\d+)$/i)
  if (!m) return [0, 0]
  return [m[1].toLowerCase() === 'p' ? 1 : 2, Number(m[2])]
}
function variantOrder(a, b) {
  const [ka, na] = variantRank(a)
  const [kb, nb] = variantRank(b)
  return ka - kb || na - nb
}

export function variantLabel(id) {
  const m = id.match(/_([a-z])(\d+)$/i)
  if (!m) return 'Normal'
  return `${m[1].toLowerCase() === 'p' ? 'Parallel' : 'Reprint'} ${m[2]}`
}

// "op01-001" / " OP01-001_P1 " → { code: 'OP01-001', variant: 'p1' | null }
export function parseCode(query) {
  const q = query.trim().replace(/\s+/g, '')
  const [code, variant] = q.split('_')
  return { code: (code ?? '').toUpperCase(), variant: variant ? variant.toLowerCase() : null }
}

// ---------- exact-match search ----------
export async function searchExact(lang, query) {
  const { code, variant } = parseCode(query)
  if (!code) return []
  const [en, local] = await Promise.all([loadIndex('EN'), lang === 'EN' ? null : loadIndex(lang)])
  if (local?.cn) return searchCn(en, local, code, variant)
  const src = local ?? en
  let ids = src.byCode.get(code) ?? []
  if (variant) ids = ids.filter((id) => id.toLowerCase() === `${code}_${variant}`.toLowerCase())

  return ids.map((id) => {
    const img = src.index[id]
    const text = en.index[id] ?? en.index[code] // English text; variants share the base card's text
    return {
      id: `onepiece:${lang}:${id}`,
      gameId: 'onepiece',
      lang,
      code,
      variantId: id,
      variant: variantLabel(id),
      name: text?.name ?? null, // null → not released in English yet
      localName: text ? null : img.name,
      rarity: RARITY[(text ?? img).rarity] ?? (text ?? img).rarity,
      category: text?.category ?? null,
      colors: text?.colors ?? [],
      cost: text?.cost ?? null,
      power: text?.power ?? null,
      counter: text?.counter ?? null,
      attributes: text?.attributes ?? [],
      types: text?.types ?? [],
      packId: en.index[code]?.pack_id ?? null,
      imageUrl: img.img_url,
      price: null,
      currency: 'USD',
    }
  })
}

function textFields(en, code) {
  const text = en.index[code]
  return {
    name: text?.name ?? null,
    rarity: text ? RARITY[text.rarity] ?? text.rarity : null,
    category: text?.category ?? null,
    colors: text?.colors ?? [],
    cost: text?.cost ?? null,
    power: text?.power ?? null,
    counter: text?.counter ?? null,
    attributes: text?.attributes ?? [],
    types: text?.types ?? [],
    packId: text?.pack_id ?? null,
  }
}

// CN versions come from the CN site's own list; English text from the base code.
function searchCn(en, cn, code, variant) {
  const rows = cn.byCode.get(code) ?? []
  const shared = textFields(en, code)
  return rows
    .filter(([, number]) => !variant || number.toLowerCase() === `${code}${variant}`.toLowerCase())
    .map(([id, number, set, img]) => ({
      id: `onepiece:CN:${code}:${id}`,
      gameId: 'onepiece',
      lang: 'CN',
      code,
      variantId: `cn${id}`,
      variant: cnVariantLabel(code, set, img),
      ...shared,
      localName: shared.name ? null : number,
      imageUrl: /^https?:/.test(img) ? img : cn.imgBase + img,
      price: null,
      currency: 'USD',
    }))
}

// ---------- English effect text (per-card file, fetched on demand) ----------
const detailCache = new Map()

export function fetchEffect(card) {
  if (!card.packId) return Promise.resolve(null)
  const key = `${card.packId}/${card.code}`
  if (!detailCache.has(key)) {
    const p = fetch(`${RAW}/english/cards/${card.packId}/${card.code}.json`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => (d ? { effect: d.effect || null, trigger: d.trigger || null } : null))
    p.catch(() => detailCache.delete(key))
    detailCache.set(key, p)
  }
  return detailCache.get(key)
}

// ---------- prices (USD, English cards) ----------
const priceCache = new Map()

function priceEndpoint(code) {
  if (code.startsWith('ST')) return 'decks/card'
  if (code.startsWith('P-')) return 'promos/card'
  return 'sets/card'
}

// → Map(lowercased variant id → market price | null when ambiguous)
export async function fetchPrices(code) {
  const hit = priceCache.get(code)
  if (hit && Date.now() - hit.at < PRICE_TTL) return hit.prices
  const res = await fetch(`${PRICE_API}/${priceEndpoint(code)}/${encodeURIComponent(code)}/`)
  const prices = new Map()
  if (res.ok) {
    const rows = await res.json()
    for (const row of Array.isArray(rows) ? rows : []) {
      const id = String(row.card_image_id ?? '').toLowerCase()
      if (!id) continue
      const price = typeof row.market_price === 'number' ? row.market_price : null
      // Same image id listed twice: fine if the price is the same, otherwise we can't tell which is which
      prices.set(id, prices.has(id) && prices.get(id) !== price ? null : price)
    }
  } else if (res.status !== 404) {
    throw new Error(`Price lookup failed (HTTP ${res.status})`)
  }
  priceCache.set(code, { at: Date.now(), prices })
  return prices
}

export function priceFor(card, prices) {
  if (card.lang !== 'EN' || !prices) return null
  return prices.get(card.variantId.toLowerCase()) ?? null
}
