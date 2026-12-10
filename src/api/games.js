// One adapter per connected game; the Search page only talks to these.
import * as op from './onepiece.js'
import * as ygo from './yugioh.js'
import * as lor from './lorcana.js'
import * as pkm from './pokemon.js'

const onepiece = {
  prepare: (lang) => Promise.all([op.loadIndex('EN'), lang === 'EN' ? null : op.loadIndex(lang)]),
  parse: (q) => q.trim().replace(/\s+/g, '').toUpperCase(), // keep a version suffix like _P1
  isComplete: (code) => !!code,
  remote: () => false,
  search: op.searchExact,
  prices: (lang, results) => (lang === 'EN' && results.length ? op.fetchPrices(results[0].code) : null),
  priceFor: (card, map) => op.priceFor(card, map),
  effect: op.fetchEffect,
  detailRows: (card) => [
    ['Rarity', card.rarity],
    ['Type', card.category],
    ['Color', card.colors?.join(' / ')],
    ['Cost', card.cost],
    ['Power', card.power],
    ['Counter', card.counter],
    ['Attribute', card.attributes?.join(' / ')],
    ['Traits', card.types?.join(' / ')],
  ].filter(([, v]) => v !== null && v !== undefined && v !== ''),
  placeholder: () => 'Card code, e.g. OP01-001',
  examples: () => 'OP01-001, ST01-012, EB01-001, P-001',
  priceSource: (lang) => (lang === 'EN' ? 'ราคา TCGplayer (แปลงเป็นบาท)' : null),
  priceNote: 'TCGplayer market',
  loadingSize: (lang) => (lang === 'CN' ? '220 KB' : '150 KB'),
}

const YGO_EXAMPLES = { EN: 'LOB-EN001, MAMO-EN038', JP: 'SD5-JP001, RC04-JP001', KR: 'SD5-KR001, RC04-KR001' }

const yugioh = {
  prepare: ygo.prepare,
  parse: (q) => ygo.parseCode(q).code,
  isComplete: ygo.isComplete,
  remote: () => true, // every lookup also fetches scans from Yugipedia
  search: ygo.search,
  prices: () => null, // included in search results
  priceFor: (card) => card.price,
  effect: ygo.effect,
  detailRows: ygo.detailRows,
  placeholder: (lang) => `Set code, e.g. ${YGO_EXAMPLES[lang].split(',')[0]}`,
  examples: (lang) => YGO_EXAMPLES[lang],
  priceSource: (lang) => (lang === 'EN' ? 'ราคา YGOPRODeck (แปลงเป็นบาท)' : null),
  priceNote: 'YGOPRODeck',
  loadingSize: (lang) => (lang === 'EN' ? '400 KB' : '190 KB'),
}

const lorcana = {
  prepare: lor.prepare,
  parse: (q) => lor.parseCode(q).code,
  isComplete: lor.isComplete,
  remote: () => true,
  search: lor.search,
  prices: () => null,
  priceFor: (card) => card.price,
  effect: lor.effect,
  detailRows: lor.detailRows,
  placeholder: () => 'Set-number, e.g. 1-115',
  examples: () => '1-115, 14-6, P1-1',
  priceSource: (lang) => (lang === 'EN' ? 'ราคา TCGplayer (แปลงเป็นบาท)' : null),
  priceNote: 'TCGplayer via Lorcast',
  loadingSize: () => 'ไม่กี่ KB',
}

const PKM_EXAMPLES = { EN: 'SVI-025, PAL-001, SV03.5-151', JP: 'SV8-025, SV1S-001, M2a-001', TH: 'SV8a-025, SV1S-001' }

const pokemon = {
  prepare: pkm.prepare,
  parse: (q) => pkm.parseCode(q).code,
  isComplete: pkm.isComplete,
  remote: () => true,
  search: pkm.search,
  prices: () => null,
  priceFor: (card) => card.price,
  effect: pkm.effect,
  detailRows: pkm.detailRows,
  placeholder: (lang) => `Set-number, e.g. ${PKM_EXAMPLES[lang].split(',')[0]}`,
  examples: (lang) => PKM_EXAMPLES[lang],
  priceSource: (lang) => (lang === 'EN' ? 'ราคา TCGplayer (แปลงเป็นบาท)' : lang === 'JP' ? 'ราคา TCGplayer Japan (แปลงเป็นบาท)' : null),
  priceNote: 'TCGplayer',
  loadingSize: () => 'ไม่กี่สิบ KB',
}

export const SEARCH_APIS = { onepiece, yugioh, lorcana, pokemon }
