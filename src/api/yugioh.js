// Yu-Gi-Oh! card lookup (exact set code, e.g. LOB-EN001 / SD5-JP001 / SD5-KR001).
//
// EN text, rarities, prices: YGOPRODeck data, downloaded daily by GitHub Actions into
//   public/data/ygo/ (YGOPRODeck asks users to store data instead of calling per request).
//   Missing prices are looked up live, one request per search (cardsetsinfo).
// JP / KR codes → card: Yugipedia redirect pages (each set number redirects to the card).
// Images (all languages): Yugipedia card scans of that exact printing (Card Gallery pages).
// Every Yugipedia answer is cached in IndexedDB for 30 days to keep requests minimal.
//
// Card data/images © Konami. Text: YGOPRODeck. Scans: Yugipedia.
import { idbGet, idbSet } from '../data/db.js'

const DATA = `${import.meta.env.BASE_URL}data/ygo/`
const SHARDS = 64
const YUGIPEDIA = 'https://yugipedia.com/api.php'
const YGOPRODECK_SET = 'https://db.ygoprodeck.com/api/v7/cardsetsinfo.php'
const INDEX_TTL = 24 * 3600_000
const YP_TTL = 30 * 24 * 3600_000

// Region codes used in Yugipedia scan file names
const REGIONS = { EN: ['EN', 'NA', 'EU', 'AU', 'OC'], JP: ['JP', 'JA'], KR: ['KR'] }
const EDITION_ORDER = ['1E', 'LE', 'UE', '']

export const RARITY_NAMES = {
  C: 'Common', R: 'Rare', SR: 'Super Rare', UR: 'Ultra Rare', ScR: 'Secret Rare', UtR: 'Ultimate Rare',
  GR: 'Ghost Rare', HGR: 'Holographic Rare', PScR: 'Prismatic Secret Rare', StR: 'Starlight Rare',
  CR: "Collector's Rare", QCScR: 'Quarter Century Secret Rare', PlScR: 'Platinum Secret Rare',
  GScR: 'Gold Secret Rare', GUR: 'Gold Rare', PGR: 'Premium Gold Rare', NPR: 'Normal Parallel Rare',
  SPR: 'Super Parallel Rare', UPR: 'Ultra Parallel Rare', EScPR: 'Extra Secret Parallel Rare',
  EScR: 'Extra Secret Rare', MLR: 'Millennium Rare', MLSR: 'Millennium Super Rare', MLUR: 'Millennium Ultra Rare',
  KCR: 'Kaiba Corporation Rare', OFR: 'Overframe Rare', SE: 'Secret Rare',
}

// ---------- cached JSON from the site ----------
const memo = {}

function cachedJson(key, url, ttl = INDEX_TTL) {
  memo[key] ??= (async () => {
    let cached = null
    try {
      cached = await idbGet(key)
    } catch {
      /* no IndexedDB */
    }
    if (cached && Date.now() - cached.at < ttl) return cached.value
    try {
      const res = await fetch(url)
      if (!res.ok) throw new Error(`Yu-Gi-Oh! card data is not available (HTTP ${res.status})`)
      const value = await res.json()
      idbSet(key, { at: Date.now(), value }).catch(() => {})
      return value
    } catch (e) {
      if (cached) return cached.value
      throw e instanceof TypeError ? new Error('Could not download the Yu-Gi-Oh! card list (offline?)') : e
    }
  })()
  memo[key].catch(() => delete memo[key])
  return memo[key]
}

const loadSets = () => cachedJson('ygo:sets', `${DATA}sets.json`).then((d) => d.sets)
const loadNames = () => cachedJson('ygo:names', `${DATA}names.json`)
const loadShard = (n) => cachedJson(`ygo:text:${n}`, `${DATA}text/${String(n).padStart(2, '0')}.json`)

async function textFor(passcode) {
  if (passcode == null) return null
  try {
    return (await loadShard(passcode % SHARDS))[passcode] ?? null
  } catch {
    return null
  }
}

export function prepare(lang) {
  return lang === 'EN' ? loadSets() : loadNames()
}

// ---------- Yugipedia ----------
export class YugipediaUnreachable extends Error {
  constructor() {
    super('ติดต่อ Yugipedia ไม่ได้ (ใช้ค้นรหัส JP/KR และรูปการ์ด) — อาจถูกบล็อกโดย extension บล็อกโฆษณา, เครือข่าย หรือ Yugipedia ขอยืนยันตัวตน ลองเปิด yugipedia.com ใน browser นี้ดูครับ')
  }
}

async function yp(params, attempt = 0) {
  const qs = new URLSearchParams({ ...params, format: 'json', formatversion: '2', origin: '*' })
  let res
  try {
    res = await fetch(`${YUGIPEDIA}?${qs}`)
  } catch {
    // network/CORS failure ("Failed to fetch") — e.g. a Cloudflare challenge page has no CORS headers
    if (attempt === 0) {
      await new Promise((r) => setTimeout(r, 800))
      return yp(params, 1)
    }
    throw new YugipediaUnreachable()
  }
  if (res.status === 429 || res.status === 503) {
    if (attempt === 0) {
      await new Promise((r) => setTimeout(r, 1500))
      return yp(params, 1)
    }
    throw new Error(`Yugipedia is busy (HTTP ${res.status}) — please try again in a moment`)
  }
  if (!res.ok) throw new Error(`Yugipedia error (HTTP ${res.status})`)
  return res.json()
}

async function ypCached(key, fn) {
  try {
    const hit = await idbGet(key)
    if (hit && Date.now() - hit.at < YP_TTL) return hit.value
  } catch {
    /* ignore */
  }
  const value = await fn()
  idbSet(key, { at: Date.now(), value }).catch(() => {})
  return value
}

// Set number → English card name (Yugipedia redirects every set number to its card), or null
function resolveCode(code) {
  return ypCached(`ygo:yp:code:${code}`, async () => {
    const d = await yp({ action: 'query', titles: code, redirects: '1' })
    const redirect = d.query?.redirects?.[0]?.to
    if (redirect) return redirect
    return null
  })
}

// All scan file names on "Card Gallery:<name>" (follows paging for popular cards)
function galleryFiles(name) {
  return ypCached(`ygo:yp:gallery:${name}`, async () => {
    const files = []
    let cont = {}
    for (let page = 0; page < 6; page++) {
      const d = await yp({ action: 'query', titles: `Card Gallery:${name}`, prop: 'images', imlimit: '500', ...cont })
      for (const p of d.query?.pages ?? []) for (const i of p.images ?? []) files.push(i.title)
      if (!d.continue?.imcontinue) break
      cont = { imcontinue: d.continue.imcontinue, continue: d.continue.continue }
    }
    return files
  })
}

async function fileUrls(titles) {
  const out = {}
  const todo = []
  for (const t of titles) {
    try {
      const hit = await idbGet(`ygo:yp:file:${t}`)
      if (hit && Date.now() - hit.at < YP_TTL) {
        out[t] = hit.value
        continue
      }
    } catch {
      /* ignore */
    }
    todo.push(t)
  }
  for (let i = 0; i < todo.length; i += 50) {
    const d = await yp({ action: 'query', titles: todo.slice(i, i + 50).join('|'), prop: 'imageinfo', iiprop: 'url' })
    const norm = Object.fromEntries((d.query?.normalized ?? []).map((n) => [n.to, n.from]))
    for (const p of d.query?.pages ?? []) {
      const url = p.imageinfo?.[0]?.url
      if (!url) continue
      const title = norm[p.title] ?? p.title
      out[title] = url
      idbSet(`ygo:yp:file:${title}`, { at: Date.now(), value: url }).catch(() => {})
    }
  }
  return out
}

const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

// "File:BlueEyesWhiteDragon-LOB-EN-UR-1E.png" → { rarity: 'UR', edition: '1E' } for set LOB, region EN
function scansFor(files, setPrefix, lang) {
  const re = new RegExp(`-${esc(setPrefix)}-(${REGIONS[lang].join('|')})-([A-Za-z]+)(?:-([A-Za-z0-9]+))?[^/]*\\.(png|jpe?g|gif|webp)$`, 'i')
  const scans = []
  for (const title of files) {
    const m = title.match(re)
    if (m) scans.push({ title, rarity: m[2], edition: (m[3] ?? '').toUpperCase() })
  }
  const rank = (s) => {
    const i = EDITION_ORDER.indexOf(s.edition)
    return i === -1 ? EDITION_ORDER.length : i
  }
  return scans.sort((a, b) => rank(a) - rank(b))
}

// ---------- search ----------
export function parseCode(query) {
  return { code: query.trim().replace(/\s+/g, '').toUpperCase() }
}

// Only look up complete codes (each JP/KR lookup is a network request)
export const isComplete = (code) => /^[A-Z0-9]{2,6}-[A-Z]{0,3}\d{3}$/.test(code)

function makeCard({ lang, code, rarityCode, rarityName, passcode, text, name, imageUrl, price }) {
  return {
    id: `yugioh:${lang}:${code}:${rarityCode || 'x'}`,
    gameId: 'yugioh',
    lang,
    code,
    variantId: `${code}:${rarityCode || 'x'}`,
    variant: rarityName || RARITY_NAMES[rarityCode] || rarityCode || 'Unknown rarity',
    name: text?.name ?? name ?? null,
    rarity: rarityCode || '?',
    category: text?.type ?? null,
    passcode: passcode ?? null,
    ygo: text,
    imageUrl: imageUrl ?? null,
    price: price ?? null,
    currency: 'USD',
  }
}

async function scanUrls(name, setPrefix, lang) {
  try {
    const scans = scansFor(await galleryFiles(name), setPrefix, lang)
    const urls = await fileUrls(scans.map((s) => s.title))
    return scans.map((s) => ({ ...s, url: urls[s.title] })).filter((s) => s.url)
  } catch {
    return [] // images are optional
  }
}

async function livePrice(code) {
  try {
    const res = await fetch(`${YGOPRODECK_SET}?setcode=${encodeURIComponent(code)}`)
    if (!res.ok) return null
    const d = await res.json()
    const n = Number(d.set_price)
    return Number.isFinite(n) && n > 0 ? { rarity: d.set_rarity, price: n } : null
  } catch {
    return null
  }
}

async function searchEN(code) {
  const sets = await loadSets()
  let rows = sets[code]
  let printed = code
  if (!rows) {
    // Early English prints say "LOB-001" on the card; databases use "LOB-EN001"
    const m = code.match(/^([A-Z0-9]+)-(\d{3})$/)
    if (m) {
      printed = `${m[1]}-EN${m[2]}`
      rows = sets[printed]
    }
  }
  if (!rows?.length) return []
  const setPrefix = printed.split('-')[0]
  const text = await textFor(rows[0][0])
  const [scans, live] = await Promise.all([
    text ? scanUrls(text.name, setPrefix, 'EN') : [],
    rows.some((r) => r[3] == null) ? livePrice(printed) : null,
  ])
  return Promise.all(rows.map(async ([passcode, rarityName, rarityCode, price]) => {
    const t = passcode === rows[0][0] ? text : await textFor(passcode)
    const scan = scans.find((s) => s.rarity.toLowerCase() === rarityCode.toLowerCase()) ?? scans[0]
    const p = price ?? (live && (!live.rarity || live.rarity === rarityName) ? live.price : null)
    return makeCard({ lang: 'EN', code: printed, rarityCode, rarityName, passcode, text: t, imageUrl: scan?.url, price: p })
  }))
}

async function searchAsia(lang, code) {
  const name = await resolveCode(code)
  if (!name) return []
  const names = await loadNames()
  const passcode = names[name.toLowerCase()]
  const text = await textFor(passcode)
  const scans = await scanUrls(name, code.split('-')[0], lang)
  // one version per rarity (best edition first)
  const byRarity = new Map()
  for (const s of scans) if (!byRarity.has(s.rarity)) byRarity.set(s.rarity, s)
  if (byRarity.size === 0) return [makeCard({ lang, code, passcode, text, name })]
  return [...byRarity.values()].map((s) =>
    makeCard({ lang, code, rarityCode: s.rarity, passcode, text, name, imageUrl: s.url }))
}

export function search(lang, query) {
  const { code } = parseCode(query)
  if (!isComplete(code)) return Promise.resolve([])
  return lang === 'EN' ? searchEN(code) : searchAsia(lang, code)
}

// ---------- detail ----------
export function detailRows(card) {
  const t = card.ygo
  if (!t) return [['Rarity', card.variant]]
  const isLink = t.linkval != null
  const isXyz = /xyz/i.test(t.type ?? '')
  return [
    ['Rarity', card.variant],
    ['Type', t.type],
    ['Attribute', t.attribute],
    [isLink ? 'Link' : isXyz ? 'Rank' : 'Level', isLink ? t.linkval : t.level],
    ['Pendulum Scale', t.scale],
    ['ATK / DEF', t.atk != null ? (isLink ? `${t.atk} / —` : `${t.atk} / ${t.def ?? '?'}`) : null],
    ['Race', t.race],
  ].filter(([, v]) => v !== null && v !== undefined && v !== '')
}

export function effect(card) {
  const t = card.ygo
  if (!t) return Promise.resolve(null)
  const text = t.pend_desc ? `[Pendulum Effect]\n${t.pend_desc}\n\n[Monster Effect]\n${t.desc}` : t.desc
  return Promise.resolve({ effect: text || null, trigger: null })
}
