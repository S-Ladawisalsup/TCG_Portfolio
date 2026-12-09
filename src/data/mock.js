// Mock data only — no real card database or API yet.
import { gameById } from './games.js'

const RARITIES = ['C', 'UC', 'R', 'SR', 'SEC']

function hash(s) {
  let h = 0
  for (const c of s) h = (h * 31 + c.charCodeAt(0)) | 0
  return Math.abs(h)
}

export function makeCard(gameId, lang, code, parallel = false) {
  const h = hash(`${gameId}|${lang}|${code}|${parallel}`)
  return {
    id: `${gameId}:${lang}:${code}${parallel ? ':P' : ''}`,
    gameId,
    lang,
    code,
    name: `${gameById[gameId].name} Card ${code.slice(-3)}${parallel ? ' (Parallel)' : ''}`,
    rarity: parallel ? 'SP' : RARITIES[h % RARITIES.length],
    price: (h % 300000) / 100, // 0–3000 THB, fake
  }
}

export function mockSearch(gameId, lang, query) {
  const q = query.trim().toUpperCase().replace(/\s+/g, '')
  if (q.length < 2) return []
  // Looks like a full code → exact card + a parallel version
  if (q.includes('-') && /\d{3}$/.test(q)) {
    return [makeCard(gameId, lang, q), makeCard(gameId, lang, q, true)]
  }
  const base = q.endsWith('-') ? q : `${q}-`
  return Array.from({ length: 6 }, (_, i) =>
    makeCard(gameId, lang, `${base}${String(i + 1).padStart(3, '0')}`),
  )
}
