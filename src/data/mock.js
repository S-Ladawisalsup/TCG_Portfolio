// Fake cards for demo data (Settings → Load demo data).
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
    price: (h % 30000) / 100, // $0–300, fake
    currency: 'USD',
  }
}
