// Disney Lorcana card lookup (exact "set-number", e.g. 1-115, P1-1).
//
// Card data, English text, EN images, prices: Lorcast (https://lorcast.com), CORS-enabled.
// Versions: Normal / Foil, taken from which TCGplayer prices exist (Enchanted → foil only).
// JP images: Takara Tomy's card images follow
//   {NNN}_DLCS{set}_{EnglishName}_{Version}_JA.png
// for sets 11 and later (verified 57/58 cards); earlier Japanese sets use a different,
// unknown naming, so those show "no JP image" instead of a wrong picture. JP prices: none.
//
// Card data © Disney / Ravensburger. JP images © Takara Tomy.
import { idbGet, idbSet } from '../data/db.js'

const API = 'https://api.lorcast.com/v0'
const JP_IMG = 'https://www.takaratomy.co.jp/products/disneylorcana/cardlist/img/card/'
const JP_FIRST_SET = 11
const SETS_TTL = 24 * 3600_000
const CARD_TTL = 12 * 3600_000
const FOIL_ONLY = new Set(['Enchanted', 'Iconic', 'Epic'])
const RARITY_SHORT = { Common: 'C', Uncommon: 'U', Rare: 'R', 'Super Rare': 'SR', Legendary: 'L', Enchanted: 'E', Epic: 'EP', Iconic: 'IC', Promo: 'P' }

// ---------- sets (for case-insensitive set codes) ----------
let setsPromise = null

export function prepare() {
  setsPromise ??= (async () => {
    let cached = null
    try {
      cached = await idbGet('lorcana:sets')
    } catch {
      /* ignore */
    }
    if (cached && Date.now() - cached.at < SETS_TTL) return cached.value
    try {
      const res = await fetch(`${API}/sets`)
      if (!res.ok) throw new Error(`Lorcana set list is not available (HTTP ${res.status})`)
      const value = (await res.json()).results.map((s) => ({ code: s.code, name: s.name }))
      idbSet('lorcana:sets', { at: Date.now(), value }).catch(() => {})
      return value
    } catch (e) {
      if (cached) return cached.value
      throw e instanceof TypeError ? new Error('Could not reach Lorcast (offline?)') : e
    }
  })()
  setsPromise.catch(() => { setsPromise = null })
  return setsPromise
}

// "1-115", "1/115", "p1 1", "14-006" → { set: '1', number: '115' }
export function parseCode(query) {
  const m = query.trim().match(/^([A-Za-z0-9]+)\s*[-/\s]\s*0*(\d+[A-Za-z]?)$/)
  if (!m) return { code: query.trim().toUpperCase(), set: null, number: null }
  return { code: `${m[1].toUpperCase()}-${m[2]}`, set: m[1], number: m[2] }
}

export const isComplete = (code) => /^[A-Z0-9]+-\d+[A-Z]?$/.test(code)

// ---------- JP image name ----------
const ascii = (s) => (s ?? '').normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/[^A-Za-z0-9]/g, '')

export function jpImageUrl(card) {
  const setNum = Number(card.set?.code)
  if (!Number.isInteger(setNum) || setNum < JP_FIRST_SET) return null
  const num = Number.parseInt(card.collector_number, 10)
  if (!Number.isFinite(num)) return null
  const parts = [String(num).padStart(3, '0'), `DLCS${setNum}`, ascii(card.name)]
  if (card.version) parts.push(ascii(card.version))
  return `${JP_IMG}${parts.join('_')}_JA.png`
}

// ---------- search ----------
async function fetchCard(setCode, number) {
  const key = `lorcana:card:${setCode}/${number}`
  try {
    const hit = await idbGet(key)
    if (hit && Date.now() - hit.at < CARD_TTL) return hit.value
  } catch {
    /* ignore */
  }
  let res
  try {
    res = await fetch(`${API}/cards/${encodeURIComponent(setCode)}/${encodeURIComponent(number)}`)
  } catch {
    throw new Error('Could not reach Lorcast (offline?)')
  }
  if (res.status === 404) return null
  if (!res.ok) throw new Error(`Lorcast error (HTTP ${res.status})`)
  const value = await res.json()
  idbSet(key, { at: Date.now(), value }).catch(() => {})
  return value
}

const usd = (v) => {
  const n = Number(v)
  return v != null && Number.isFinite(n) && n > 0 ? n : null
}

function versionsOf(c) {
  const normal = usd(c.prices?.usd)
  const foil = usd(c.prices?.usd_foil)
  if (normal == null && foil == null) {
    return FOIL_ONLY.has(c.rarity) ? [['Foil', null]] : [['Normal', null], ['Foil', null]]
  }
  const out = []
  if (normal != null) out.push(['Normal', normal])
  if (foil != null) out.push(['Foil', foil])
  return out
}

export async function search(lang, query) {
  const { code, set, number } = parseCode(query)
  if (!set || !isComplete(code)) return []
  const sets = await prepare()
  const setCode = sets.find((s) => s.code.toLowerCase() === set.toLowerCase())?.code
  if (!setCode) return []
  const c = await fetchCard(setCode, number)
  if (!c) return []

  const enImage = c.image_uris?.digital?.normal ?? c.image_uris?.digital?.large ?? null
  const jpImage = lang === 'JP' ? jpImageUrl(c) : null
  const displayCode = `${setCode}-${c.collector_number}`
  return versionsOf(c).map(([variant, price]) => ({
    id: `lorcana:${lang}:${displayCode}:${variant.toLowerCase()}`,
    gameId: 'lorcana',
    lang,
    code: displayCode,
    variantId: `${displayCode}:${variant.toLowerCase()}`,
    variant,
    name: c.version ? `${c.name} – ${c.version}` : c.name,
    rarity: c.rarity,
    rarityShort: RARITY_SHORT[c.rarity] ?? c.rarity,
    category: (c.type ?? []).join(' / ') || null,
    lorcana: {
      setName: c.set?.name, ink: c.inks?.join(' / ') ?? c.ink, cost: c.cost, inkwell: c.inkwell,
      strength: c.strength, willpower: c.willpower, lore: c.lore, moveCost: c.move_cost,
      classifications: c.classifications, text: c.text, flavor: c.flavor_text,
    },
    imageUrl: lang === 'JP' ? jpImage : enImage,
    noLocalImage: lang === 'JP' && !jpImage,
    price: lang === 'EN' ? price : null,
    currency: 'USD',
  }))
}

// ---------- detail ----------
export function detailRows(card) {
  const l = card.lorcana ?? {}
  return [
    ['Version', card.variant],
    ['Rarity', card.rarity],
    ['Set', l.setName],
    ['Type', card.category],
    ['Ink', l.ink],
    ['Cost', l.cost != null ? `${l.cost}${l.inkwell ? ' · Inkwell' : ''}` : null],
    ['Strength / Willpower', l.strength != null ? `${l.strength} / ${l.willpower ?? '?'}` : null],
    ['Lore', l.lore],
    ['Move cost', l.moveCost],
    ['Classifications', l.classifications?.join(' · ')],
  ].filter(([, v]) => v !== null && v !== undefined && v !== '')
}

export function effect(card) {
  const l = card.lorcana ?? {}
  const parts = [l.text, l.flavor ? `“${l.flavor}”` : null].filter(Boolean)
  return Promise.resolve({ effect: parts.join('\n\n') || null, trigger: null })
}
