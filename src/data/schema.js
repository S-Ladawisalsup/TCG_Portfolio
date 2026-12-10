// User data model (schema v1) + pure operations on it.
//
// {
//   schemaVersion: 1, updatedAt,
//   cards:       { [cardId]: card }                         — card info cache
//   collections: { [id]: { id, name, createdAt, updatedAt, deleted? } }
//   items:       { [id]: { id, collectionId, cardId, qty, addedAt, updatedAt, deleted? } }
//   history:     [ { id, type: 'add'|'remove', cardId, collectionId, collectionName, qty, at } ]
// }
//
// Deletes are tombstones (deleted: true) so they survive merging between devices.
// All timestamps are ISO strings (UTC), which compare correctly as strings.
import { makeCard } from './mock.js'

export const SCHEMA_VERSION = 1

export function emptyData() {
  return { schemaVersion: SCHEMA_VERSION, updatedAt: new Date(0).toISOString(), cards: {}, collections: {}, items: {}, history: [] }
}

export function migrate(raw) {
  if (!raw || typeof raw !== 'object') return null
  if (raw.schemaVersion === 1 && raw.collections && raw.items) {
    return {
      ...emptyData(),
      ...raw,
      cards: raw.cards ?? {},
      history: Array.isArray(raw.history) ? raw.history : [],
    }
  }
  return null // unknown format
}

const touch = (d, at) => ({ ...d, updatedAt: at > d.updatedAt ? at : d.updatedAt })

// ---------- selectors ----------
export const listCollections = (d) =>
  Object.values(d.collections).filter((c) => !c.deleted).sort((a, b) => a.createdAt.localeCompare(b.createdAt))

export const itemsIn = (d, collectionId) =>
  Object.values(d.items)
    .filter((i) => !i.deleted && i.collectionId === collectionId)
    .sort((a, b) => b.addedAt.localeCompare(a.addedAt))

export const findItem = (d, collectionId, cardId) =>
  Object.values(d.items).find((i) => i.collectionId === collectionId && i.cardId === cardId)

// Never undefined — falls back to a placeholder if the card info is missing
export const cardOf = (d, cardId) =>
  d.cards[cardId] ?? { id: cardId, name: 'Unknown card', code: String(cardId).split(':').pop(), gameId: '', lang: '?', rarity: '?', price: null }

export const totalQty = (items) => items.reduce((s, i) => s + i.qty, 0)
// Known prices summed per currency, e.g. { USD: 12.5 } (cards without a price are skipped)
export function totalValue(d, items) {
  const sums = {}
  for (const i of items) {
    const c = d.cards[i.cardId]
    if (typeof c?.price === 'number') {
      const cur = c.currency ?? 'USD'
      sums[cur] = (sums[cur] ?? 0) + c.price * i.qty
    }
  }
  return sums
}

// ---------- operations (pure; caller supplies ids + timestamp) ----------
export function createCollection(d, { id, name, at }) {
  return touch({ ...d, collections: { ...d.collections, [id]: { id, name, createdAt: at, updatedAt: at } } }, at)
}

export function deleteCollection(d, { id, at }) {
  const col = d.collections[id]
  if (!col || col.deleted) return d
  const items = { ...d.items }
  for (const i of Object.values(items)) {
    if (i.collectionId === id && !i.deleted) items[i.id] = { ...i, qty: 0, deleted: true, updatedAt: at }
  }
  return touch({ ...d, collections: { ...d.collections, [id]: { ...col, deleted: true, updatedAt: at } }, items }, at)
}

// delta > 0 adds copies, delta < 0 removes copies (item is tombstoned at qty 0)
export function changeQty(d, { collectionId, card, delta, at, itemId, historyId }) {
  const col = d.collections[collectionId]
  if (!col || col.deleted) return d
  const existing = findItem(d, collectionId, card.id)
  const prev = existing && !existing.deleted ? existing.qty : 0
  const qty = Math.max(0, prev + delta)
  const applied = qty - prev
  if (applied === 0) return d
  const item = existing
    ? { ...existing, qty, deleted: qty === 0 ? true : undefined, updatedAt: at, ...(prev === 0 ? { addedAt: at } : {}) }
    : { id: itemId, collectionId, cardId: card.id, qty, addedAt: at, updatedAt: at }
  const entry = {
    id: historyId, type: applied > 0 ? 'add' : 'remove', cardId: card.id,
    collectionId, collectionName: col.name, qty: Math.abs(applied), at,
  }
  return touch({
    ...d,
    cards: { ...d.cards, [card.id]: card },
    items: { ...d.items, [item.id]: item },
    history: [entry, ...d.history],
  }, at)
}

// ---------- merge (for sync + import) ----------
function mergeMap(a = {}, b = {}) {
  const out = { ...a }
  for (const [id, r] of Object.entries(b)) {
    const l = out[id]
    if (!l || r.updatedAt > l.updatedAt) out[id] = r
  }
  return out
}

const byNewest = (p, q) => q.at.localeCompare(p.at) || p.id.localeCompare(q.id)

export function mergeData(a, b) {
  if (!a) return b
  if (!b) return a
  const history = new Map()
  for (const h of a.history) history.set(h.id, h)
  for (const h of b.history) history.set(h.id, h)
  return {
    schemaVersion: SCHEMA_VERSION,
    updatedAt: a.updatedAt > b.updatedAt ? a.updatedAt : b.updatedAt,
    cards: { ...b.cards, ...a.cards },
    collections: mergeMap(a.collections, b.collections),
    items: mergeMap(a.items, b.items),
    history: [...history.values()].sort(byNewest),
  }
}

function stable(v) {
  if (Array.isArray(v)) return `[${v.map(stable).join(',')}]`
  if (v && typeof v === 'object') {
    return `{${Object.keys(v).filter((k) => v[k] !== undefined).sort()
      .map((k) => `${JSON.stringify(k)}:${stable(v[k])}`).join(',')}}`
  }
  return JSON.stringify(v)
}

// Content identity, ignoring key order and the top-level updatedAt
export const fingerprint = (d) => stable({ ...d, updatedAt: undefined })

// ---------- demo data ----------
export function demoData() {
  const H = 3600_000
  const now = Date.now()
  const t = (h) => new Date(now - h * H).toISOString()
  let n = 0
  const id = (p) => `demo-${p}-${++n}`
  const c1 = makeCard('onepiece', 'JP', 'OP01-016')
  const c2 = makeCard('pokemon', 'TH', 'SV8-025')
  const c3 = makeCard('yugioh', 'EN', 'LOB-EN001')
  const c4 = makeCard('vanguard', 'TH', 'DZ-BT01-005')
  const c5 = makeCard('onepiece', 'EN', 'OP05-119')

  let d = emptyData()
  d = createCollection(d, { id: 'demo-main', name: 'Main Binder', at: t(72) })
  d = createCollection(d, { id: 'demo-trade', name: 'For Trade', at: t(48) })
  d = createCollection(d, { id: 'demo-wish', name: 'Wishlist', at: t(24) })
  const qty = (col, card, h, delta) => {
    d = changeQty(d, { collectionId: col, card, delta, at: t(h), itemId: id('i'), historyId: id('h') })
  }
  qty('demo-main', c3, 50, 1)
  qty('demo-main', c2, 26, 1)
  qty('demo-trade', c5, 6, 1)
  qty('demo-trade', c4, 5, 1)
  qty('demo-trade', c5, 4, -1)
  qty('demo-main', c1, 2, 2)
  return d
}
