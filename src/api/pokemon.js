// Pokémon card lookup (exact "SET-NUMBER": EN "SVI-025", JP/TH "SV8-025").
//
// Cards, images (EN / JP / TH): TCGdex (https://tcgdex.dev), CORS-enabled.
//   EN set abbreviations (SVI, PAL…) resolve via TCGdex's abbreviation filter.
// English text:
//   EN — the card itself.
//   JP / TH — TCGdex has no English translation of Asian sets and their numbering differs
//   from English sets, so the English *Pokémon name* comes from the Pokédex number; attack
//   text stays in the card's language (labelled as such). Trainers/Energy keep local names.
// Prices: EN — TCGplayer via TCGdex; JP — TCGplayer "Pokemon Japan" via tcgcsv, built daily
//   by GitHub Actions into public/data/pokemon-jp-prices.json; TH — none.
//
// Card data/images © Pokémon / Nintendo / Creatures / GAME FREAK.
import { idbGet, idbSet } from '../data/db.js'

const API = 'https://api.tcgdex.net/v2'
const LANG = { EN: 'en', JP: 'ja', TH: 'th' }
const DAY = 24 * 3600_000

// ---------- cached fetch ----------
const memo = {}

function cached(key, url, ttl = DAY, { allow404 = false } = {}) {
  memo[key] ??= (async () => {
    let hit = null
    try {
      hit = await idbGet(key)
    } catch {
      /* ignore */
    }
    if (hit && Date.now() - hit.at < ttl) return hit.value
    let res
    try {
      res = await fetch(url)
    } catch {
      if (hit) return hit.value
      throw new Error('Could not reach TCGdex (offline?)')
    }
    if (allow404 && res.status === 404) return null
    if (!res.ok) {
      if (hit) return hit.value
      throw new Error(`TCGdex error (HTTP ${res.status})`)
    }
    const value = await res.json()
    idbSet(key, { at: Date.now(), value }).catch(() => {})
    return value
  })()
  memo[key].catch(() => delete memo[key])
  return memo[key]
}

const loadSets = (lang) => cached(`pkm:sets:${lang}`, `${API}/${LANG[lang]}/sets`)
const loadSet = (lang, id) => cached(`pkm:set:${lang}:${id}`, `${API}/${LANG[lang]}/sets/${encodeURIComponent(id)}`, DAY, { allow404: true })
const loadCard = (lang, id) => cached(`pkm:card:${lang}:${id}`, `${API}/${LANG[lang]}/cards/${encodeURIComponent(id)}`, 12 * 3600_000, { allow404: true })
const byAbbreviation = (abbr) =>
  cached(`pkm:abbr:${abbr}`, `${API}/en/sets?abbreviation.official=${encodeURIComponent(abbr)}`, 7 * DAY)
const englishDexName = (dex) => cached(`pkm:dex:${dex}`, `${API}/en/dex-ids/${dex}`, 30 * DAY, { allow404: true })
  .then((d) => d?.cards?.[0]?.name ?? null).catch(() => null)
const loadJpPrices = () => cached('pkm:jp-prices', `${import.meta.env.BASE_URL}data/pokemon-jp-prices.json`, 12 * 3600_000)
  .catch(() => null)

export function prepare(lang) {
  return loadSets(lang)
}

// ---------- code parsing ----------
// "SVI-025", "svi 25", "SVI 025/198", "SV8-025", "sv03.5-151", "SV-P-001"
export function parseCode(query) {
  const m = query.trim().match(/^(.+)[\s-]+([A-Za-z]{0,4}\d+[A-Za-z]?)(?:\/\d+)?$/)
  if (!m) return { code: query.trim().toUpperCase(), set: null, number: null }
  const set = m[1].trim()
  return { code: `${set.toUpperCase()}-${m[2].toUpperCase()}`, set, number: m[2] }
}

export const isComplete = (code) => /^.+-[A-Z]{0,4}\d+[A-Z]?$/.test(code)

async function resolveSetId(lang, set) {
  const sets = await loadSets(lang)
  const direct = sets.find((s) => s.id.toLowerCase() === set.toLowerCase())
  if (direct) return direct.id
  if (lang === 'EN') {
    const hits = await byAbbreviation(set.toUpperCase())
    if (hits?.length) return hits[0].id
  }
  return null
}

function sameNumber(localId, number) {
  if (localId.toLowerCase() === number.toLowerCase()) return true
  return /^\d+$/.test(localId) && /^\d+$/.test(number) && Number(localId) === Number(number)
}

// ---------- names ----------
const SUFFIXES = ['VSTAR', 'VMAX', 'V-UNION', 'ex', 'EX', 'GX', 'V', 'BREAK', 'LV.X', 'Prime']

async function englishName(lang, card) {
  if (lang === 'EN') return card.name
  const dex = card.dexId?.[0]
  if (card.category !== 'Pokemon' || !dex) return null
  const base = await englishDexName(dex)
  if (!base) return null
  const local = card.name ?? ''
  const suffix = SUFFIXES.find((s) => local.endsWith(s))
  const mega = /^(メガ|เมก้า|Mega)/.test(local) ? 'Mega ' : ''
  return `${mega}${base}${suffix ? ` ${suffix}` : ''}`
}

// ---------- variants + prices ----------
const VARIANTS = [
  ['normal', 'Normal', ['normal'], ['Normal']],
  ['reverse', 'Reverse Holo', ['reverse-holofoil', 'reverse'], ['Reverse Holofoil']],
  ['holo', 'Holo', ['holofoil', 'holo'], ['Holofoil']],
  ['firstEdition', '1st Edition', ['1st-edition-holofoil', '1st-edition-normal', '1st-edition'], ['1st Edition Holofoil', '1st Edition Normal', '1st Edition']],
]

function tcgplayerUsd(pricing, keys) {
  const tp = pricing?.tcgplayer
  if (!tp) return null
  for (const k of keys) {
    const p = tp[k]?.marketPrice ?? tp[k]?.midPrice
    if (p > 0) return p
  }
  return null
}

export async function search(lang, query) {
  const { code, set, number } = parseCode(query)
  if (!set || !isComplete(code)) return []
  const setId = await resolveSetId(lang, set)
  if (!setId) return []
  const s = await loadSet(lang, setId)
  const brief = s?.cards?.find((c) => sameNumber(c.localId, number))
  if (!brief) return []
  const card = (await loadCard(lang, brief.id)) ?? brief
  const name = await englishName(lang, card)
  const jpPrices = lang === 'JP' ? await loadJpPrices() : null
  const jpRow = jpPrices?.sets?.[setId.toUpperCase()]?.[card.localId?.toUpperCase()] ?? null

  const flags = card.variants ?? {}
  let variants = VARIANTS.filter(([flag]) => flags[flag])
  if (variants.length === 0) variants = [VARIANTS[0]]

  // as printed on the card: EN uses the set abbreviation (SVI), JP/TH the set code (SV8a)
  const printed = `${lang === 'EN' ? (s.abbreviation?.official ?? setId).toUpperCase() : setId}-${card.localId}`
  const image = card.image ?? brief.image ?? null

  return variants.map(([flag, label, enKeys, jpKeys]) => {
    let price = null
    if (lang === 'EN') price = tcgplayerUsd(card.pricing, enKeys)
    if (lang === 'JP' && jpRow) {
      price = jpKeys.map((k) => jpRow[k]).find((p) => p > 0) ?? null
      if (price == null && variants.length === 1) price = Object.values(jpRow)[0] ?? null
    }
    return {
      id: `pokemon:${lang}:${card.id}:${flag}`,
      gameId: 'pokemon',
      lang,
      code: printed,
      variantId: `${card.id}:${flag}`,
      variant: label,
      name,
      localName: name ? null : card.name,
      rarity: card.rarity && card.rarity !== 'None' ? card.rarity : null,
      category: card.category === 'Pokemon' ? 'Pokémon' : card.category ?? null,
      pkm: {
        setName: s.name, hp: card.hp, types: card.types, stage: card.stage, dexId: card.dexId,
        attacks: card.attacks, abilities: card.abilities, effect: card.effect, trainerType: card.trainerType,
        energyType: card.energyType, weaknesses: card.weaknesses, retreat: card.retreat,
        regulationMark: card.regulationMark, illustrator: card.illustrator, localName: card.name,
      },
      imageUrl: image ? `${image}/low.webp` : null,
      imageUrlLarge: image ? `${image}/high.webp` : null,
      noLocalImage: !image,
      price,
      currency: 'USD',
    }
  })
}

// ---------- detail ----------
export function detailRows(card) {
  const p = card.pkm ?? {}
  return [
    ['Version', card.variant],
    ['Rarity', card.rarity],
    ['Set', p.setName],
    [card.lang === 'EN' ? null : 'Card name', card.lang === 'EN' ? null : p.localName],
    ['Category', p.trainerType ? `Trainer · ${p.trainerType}` : p.energyType ? `Energy · ${p.energyType}` : card.category],
    ['HP', p.hp],
    ['Type', p.types?.join(' / ')],
    ['Stage', p.stage],
    ['Weakness', p.weaknesses?.map((w) => `${w.type} ${w.value ?? ''}`.trim()).join(', ')],
    ['Retreat', p.retreat],
    ['Regulation', p.regulationMark],
    ['Pokédex', p.dexId?.map((d) => `#${d}`).join(', ')],
    ['Illustrator', p.illustrator],
  ].filter(([k, v]) => k && v !== null && v !== undefined && v !== '')
}

export function effect(card) {
  const p = card.pkm ?? {}
  const lines = []
  for (const a of p.abilities ?? []) lines.push(`[${a.type ?? 'Ability'}] ${a.name}\n${a.effect ?? ''}`.trim())
  for (const a of p.attacks ?? []) {
    const cost = a.cost?.length ? `[${a.cost.join(' ')}] ` : ''
    lines.push(`${cost}${a.name}${a.damage ? ` — ${a.damage}` : ''}${a.effect ? `\n${a.effect}` : ''}`)
  }
  if (p.effect) lines.push(p.effect)
  let text = lines.join('\n\n') || null
  if (text && card.lang !== 'EN') text = `(ข้อความบนการ์ดภาษา ${card.lang} — ยังไม่มีคำแปลอังกฤษของการ์ดใบนี้)\n\n${text}`
  return Promise.resolve({ effect: text, trigger: null })
}
