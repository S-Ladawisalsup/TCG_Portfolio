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

export function seedState() {
  const now = Date.now()
  const H = 3600_000
  const c1 = makeCard('onepiece', 'JP', 'OP01-016')
  const c2 = makeCard('pokemon', 'TH', 'SV8-025')
  const c3 = makeCard('yugioh', 'EN', 'LOB-EN001')
  const c4 = makeCard('vanguard', 'TH', 'DZ-BT01-005')
  const c5 = makeCard('onepiece', 'EN', 'OP05-119')
  const entry = (uid, card, addedAt) => ({ uid, card, addedAt })
  return {
    collections: [
      { id: 'main', name: 'Main Binder', createdAt: now - 72 * H, cards: [entry('e1', c1, now - 2 * H), entry('e2', c2, now - 26 * H), entry('e3', c3, now - 50 * H)] },
      { id: 'trade', name: 'For Trade', createdAt: now - 48 * H, cards: [entry('e4', c4, now - 5 * H)] },
      { id: 'wish', name: 'Wishlist', createdAt: now - 24 * H, cards: [] },
    ],
    history: [
      { id: 'h1', type: 'add', card: c1, collectionId: 'main', collectionName: 'Main Binder', at: now - 2 * H },
      { id: 'h2', type: 'remove', card: c5, collectionId: 'trade', collectionName: 'For Trade', at: now - 4 * H },
      { id: 'h3', type: 'add', card: c4, collectionId: 'trade', collectionName: 'For Trade', at: now - 5 * H },
      { id: 'h4', type: 'add', card: c5, collectionId: 'trade', collectionName: 'For Trade', at: now - 6 * H },
      { id: 'h5', type: 'add', card: c2, collectionId: 'main', collectionName: 'Main Binder', at: now - 26 * H },
      { id: 'h6', type: 'add', card: c3, collectionId: 'main', collectionName: 'Main Binder', at: now - 50 * H },
    ],
  }
}
