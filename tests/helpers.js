import { expect } from '@playwright/test'

// 1×1 transparent PNG
const PIXEL = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=', 'base64')

// Fixed exchange rate for tests: 1 USD = ฿34
export const FX = { result: 'success', time_last_update_utc: 'Thu, 10 Dec 2026 00:00:00 +0000', rates: { USD: 1, THB: 34, JPY: 160 } }

// Offline-friendly defaults for every test: fixed FX rate, blank game-picker artwork
export async function stubExternals(context, { fx = true } = {}) {
  await context.route('https://open.er-api.com/**', (route) =>
    fx ? route.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(FX) })
       : route.abort())
  await context.route('https://api.frankfurter.dev/**', (route) => route.abort())
  for (const host of ['https://s4.anilist.co/**', 'https://thumb.wikimedia.org/**', 'https://images.weserv.nl/**']) {
    await context.route(host, (route) => route.fulfill({ status: 200, contentType: 'image/png', headers: { 'access-control-allow-origin': '*' }, body: PIXEL }))
  }
}

// Each Playwright test gets a fresh browser context → empty IndexedDB/localStorage.
export async function openApp(page, hash = '', opts) {
  if (!page.__stubbed) {
    await stubExternals(page.context(), opts)
    page.__stubbed = true
  }
  page.on('pageerror', (err) => { throw err })
  await page.goto(`./${hash}`)
  await expect(page.locator('[aria-busy="true"]')).toHaveCount(0)
}

export async function loadDemo(page) {
  await page.goto('./#/settings')
  await page.getByRole('button', { name: 'Load demo data' }).click()
  await expect(page.getByText('3 collections')).toBeVisible()
}

// In-memory fake of the GitHub REST endpoints the app uses.
// Shared by several browser contexts to simulate several devices.
export function fakeGitHub({ isPrivate = true } = {}) {
  const state = { text: null, sha: null, version: 0, puts: 0, beforePut: null }
  const cors = {
    'access-control-allow-origin': '*',
    'access-control-allow-headers': '*',
    'access-control-allow-methods': 'GET, PUT, OPTIONS',
  }
  const json = (route, status, body) => route.fulfill({ status, headers: cors, contentType: 'application/json', body: JSON.stringify(body) })

  async function handler(route) {
    const req = route.request()
    const { pathname } = new URL(req.url())
    if (req.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: cors })
    if (req.headers().authorization !== 'Bearer test-token') return json(route, 401, { message: 'Bad credentials' })

    if (pathname === '/repos/me/tcg-data') {
      return json(route, 200, { private: isPrivate, permissions: { push: true } })
    }
    if (pathname === '/repos/me/tcg-data/contents/data.json') {
      if (req.method() === 'GET') {
        if (!state.text) return json(route, 404, { message: 'Not Found' })
        return json(route, 200, { sha: state.sha, encoding: 'base64', content: Buffer.from(state.text).toString('base64') })
      }
      if (req.method() === 'PUT') {
        if (state.beforePut) {
          const fn = state.beforePut
          state.beforePut = null
          fn(state)
        }
        const body = req.postDataJSON()
        if ((body.sha ?? null) !== state.sha) return json(route, 409, { message: 'data.json does not match sha' })
        state.text = Buffer.from(body.content, 'base64').toString('utf8')
        state.sha = `sha-${++state.version}`
        state.puts++
        return json(route, 200, { content: { sha: state.sha } })
      }
    }
    return json(route, 404, { message: 'Not Found' })
  }

  return {
    state,
    attach: (context) => context.route('https://api.github.com/**', handler),
    data: () => (state.text ? JSON.parse(state.text) : null),
    setData: (d) => {
      state.text = JSON.stringify(d)
      state.sha = `sha-${++state.version}`
    },
  }
}

export async function connectSync(page) {
  await page.goto('./#/settings')
  await page.getByLabel('Owner').fill('me')
  await page.getByLabel('Repository').fill('tcg-data')
  await page.getByLabel('Token').fill('test-token')
  await page.getByRole('button', { name: 'Connect' }).click()
  await expect(page.getByTestId('sync-status')).toHaveText(/Synced/)
}

// ---------- fake card-data APIs (punk-records, optcgapi, image proxy) ----------
const zoro = (img, name = 'Roronoa Zoro') => ({
  attributes: ['Slash'], card_id: 'OP01-001', category: 'Leader', colors: ['Red'], cost: 5, counter: null,
  img_url: img, keywords: [], name, pack_id: '569101', power: 5000, rarity: 'Leader', types: ['Supernovas', 'Straw Hat Crew'],
})
const EN = 'https://en.onepiece-cardgame.com/images/cardlist/card/'
const JP = 'https://www.onepiece-cardgame.com/images/cardlist/card/'
export const FIXTURES = {
  enIndex: {
    'OP01-001': zoro(`${EN}OP01-001.png`),
    'OP01-001_p1': zoro(`${EN}OP01-001_p1.png`),
    'OP01-001_p2': zoro(`${EN}OP01-001_p2.png`),
  },
  jpIndex: {
    'OP01-001': zoro(`${JP}OP01-001.png`, 'ロロノア・ゾロ'),
    'OP01-001_p1': zoro(`${JP}OP01-001_p1.png`, 'ロロノア・ゾロ'),
    'OP01-001_p2': zoro(`${JP}OP01-001_p2.png`, 'ロロノア・ゾロ'),
    'OP01-001_p3': zoro(`${JP}OP01-001_p3.png`, 'ロロノア・ゾロ'),
    'P-038': { ...zoro(`${JP}P-038.png`, 'ジュエリー・ボニー'), card_id: 'P-038', rarity: 'Promo' }, // not in English yet
  },
  enCard: { id: 'OP01-001', effect: '[DON!! x1] [Your Turn] All of your Characters gain +1000 power.', trigger: null },
  cn: {
    generatedAt: '2026-12-10T03:30:00.000Z',
    source: 'onepiece-cardgame.cn',
    imgBase: 'https://source.windoent.com/OnePiecePc/Picture/',
    cards: {
      'OP01-001': [
        [1572, 'OP01-001', 'OPC-01', '1669722042383OP01-001.png'],
        [1573, 'OP01-001P', 'OPC-01', '1669722042386OP01-001P.png'],
        [2181, 'OP01-001', 'Limited', '1683776718015OP01-001SP.png'],
      ],
    },
  },
  prices: [
    { card_image_id: 'OP01-001', market_price: 1.58 },
    { card_image_id: 'OP01-001_p1', market_price: 644.09 },
  ],
}

export async function mockCardApis(context) {
  const json = (route, body, status = 200) =>
    route.fulfill({ status, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(body) })
  await context.route('https://raw.githubusercontent.com/buhbbl/punk-records/**', (route) => {
    const path = new URL(route.request().url()).pathname
    if (path.endsWith('/english/index/cards_by_id.json')) return json(route, FIXTURES.enIndex)
    if (path.endsWith('/japanese/index/cards_by_id.json')) return json(route, FIXTURES.jpIndex)
    if (path.endsWith('/english/cards/569101/OP01-001.json')) return json(route, FIXTURES.enCard)
    return json(route, { message: 'not found' }, 404)
  })
  await context.route('**/data/onepiece-cn.json', (route) => json(route, FIXTURES.cn))
  await context.route('https://optcgapi.com/**', (route) =>
    route.request().url().includes('/OP01-001/') ? json(route, FIXTURES.prices) : json(route, { error: 'Card not found.' }, 404))
  await context.route('https://images.weserv.nl/**', (route) =>
    route.fulfill({ status: 200, contentType: 'image/png', headers: { 'access-control-allow-origin': '*' }, body: PIXEL }))
}

// ---------- fake Yu-Gi-Oh! data (YGOPRODeck files, Yugipedia, cardsetsinfo) ----------
export const YGO = {
  sets: {
    generatedAt: '2026-12-10T03:30:00.000Z',
    sets: {
      'LOB-EN001': [[89631139, 'Ultra Rare', 'UR', null]],
      'MAMO-EN038': [[4731783, 'Secret Rare', 'ScR', 12.5], [4731783, 'Ultra Rare', 'UR', null]],
    },
  },
  names: { 'blue-eyes white dragon': 89631139, 'gilford the legend': 69933858, 'a bao a qu, the lightless shadow': 4731783 },
  text: {
    89631139: { name: 'Blue-Eyes White Dragon', type: 'Normal Monster', race: 'Dragon', attribute: 'LIGHT', level: 8, atk: 3000, def: 2500, linkval: null, scale: null, desc: 'This legendary dragon is a powerful engine of destruction.', pend_desc: null },
    69933858: { name: 'Gilford the Legend', type: 'Effect Monster', race: 'Warrior', attribute: 'EARTH', level: 8, atk: 2600, def: 2000, linkval: null, scale: null, desc: 'Cannot be Special Summoned.', pend_desc: null },
    4731783: { name: 'A Bao A Qu, the Lightless Shadow', type: 'Link Monster', race: 'Fiend', attribute: 'DARK', level: null, atk: 2800, def: null, linkval: 4, scale: null, desc: '2+ monsters', pend_desc: null },
  },
  redirects: { 'SD5-JP001': 'Gilford the Legend', 'SD5-KR001': 'Gilford the Legend' },
  galleries: {
    'Card Gallery:Gilford the Legend': ['File:GilfordtheLegend-SD5-JP-UR.jpg', 'File:GilfordtheLegend-SD5-KR-UR-1E.png', 'File:GilfordtheLegend-SD5-KR-UR-UE.png', 'File:GilfordtheLegend-SD5-EN-UR-1E.png'],
    'Card Gallery:Blue-Eyes White Dragon': ['File:BlueEyesWhiteDragon-LOB-EN-UR-UE.png', 'File:BlueEyesWhiteDragon-LOB-EN-UR-1E.png', 'File:BlueEyesWhiteDragon-SDK-NA-UR-1E.png'],
    'Card Gallery:A Bao A Qu, the Lightless Shadow': ['File:ABaoAQutheLightlessShadow-MAMO-EN-ScR-1E.png', 'File:ABaoAQutheLightlessShadow-MAMO-EN-UR-1E.png'],
  },
}

export async function mockYugioh(context) {
  const calls = { yugipedia: 0, ygoprodeck: 0 }
  const json = (route, body, status = 200) =>
    route.fulfill({ status, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(body) })
  await context.route('**/data/ygo/sets.json', (r) => json(r, YGO.sets))
  await context.route('**/data/ygo/names.json', (r) => json(r, YGO.names))
  await context.route('**/data/ygo/text/*.json', (r) => json(r, YGO.text))
  await context.route('https://yugipedia.com/api.php**', (route) => {
    calls.yugipedia++
    const q = new URL(route.request().url()).searchParams
    const titles = q.get('titles') ?? ''
    if (q.get('prop') === 'images') return json(route, { query: { pages: [{ title: titles, images: (YGO.galleries[titles] ?? []).map((title) => ({ title })) }] } })
    if (q.get('prop') === 'imageinfo') {
      return json(route, { query: { pages: titles.split('|').map((t) => ({ title: t, imageinfo: [{ url: `https://img.yugipedia.com/x/${t.replace('File:', '')}` }] })) } })
    }
    const to = YGO.redirects[titles]
    return json(route, to ? { query: { redirects: [{ from: titles, to }], pages: [{ title: to }] } } : { query: { pages: [{ title: titles, missing: true }] } })
  })
  await context.route('https://db.ygoprodeck.com/**', (route) => {
    calls.ygoprodeck++
    const code = new URL(route.request().url()).searchParams.get('setcode')
    return code === 'LOB-EN001'
      ? json(route, { id: 89631139, name: 'Blue-Eyes White Dragon', set_code: 'LOB-EN001', set_rarity: 'Ultra Rare', set_price: '253.34' })
      : json(route, { error: 'No card matching your query was found in the database' }, 400)
  })
  return calls
}

// ---------- fake Lorcast ----------
const lorCard = (set, num, name, version, rarity, prices, extra = {}) => ({
  id: `crd_${set}_${num}`, name, version, rarity, collector_number: String(num), lang: 'en', prices,
  set: { code: String(set), name: `Set ${set}` }, type: ['Character'], inks: null, ink: 'Ruby', cost: 8, inkwell: true,
  strength: 5, willpower: 5, lore: 4, move_cost: null, classifications: ['Dreamborn', 'Hero'],
  text: 'Evasive (Only characters with Evasive can challenge this character.)', flavor_text: 'When defeat looms…',
  image_uris: { digital: { normal: `https://cards.lorcast.io/card/digital/normal/${set}-${num}.avif` } }, ...extra,
})
export const LORCAST = {
  sets: [{ code: '1', name: 'The First Chapter' }, { code: 'P1', name: 'Promo Set 1' }, { code: '11', name: 'Winterspell' }, { code: '14', name: 'Hyperia City' }],
  cards: {
    '1/115': lorCard(1, 115, 'Mickey Mouse', 'Brave Little Tailor', 'Legendary', { usd: '10.86', usd_foil: '80.86' }),
    '1/207': lorCard(1, 207, 'Elsa', 'Spirit of Winter', 'Enchanted', { usd_foil: '920.1' }),
    'P1/1': lorCard('P1', 1, 'Mickey Mouse', 'Brave Little Tailor', 'Promo', { usd: '1192' }),
    '14/6': lorCard(14, 6, 'Miriam Mendelsohn', 'Front-Row Fan', 'Uncommon', { usd: '0.05', usd_foil: '0.4' }),
    '11/1': lorCard(11, 1, 'Agustín Madrigal', "Grandma's Helper", 'Common', {}),
  },
}

export async function mockLorcana(context) {
  const calls = { lorcast: 0 }
  const json = (route, body, status = 200) =>
    route.fulfill({ status, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(body) })
  await context.route('https://api.lorcast.com/**', (route) => {
    calls.lorcast++
    const path = new URL(route.request().url()).pathname.replace('/v0/', '')
    if (path === 'sets') return json(route, { results: LORCAST.sets })
    const card = LORCAST.cards[path.replace('cards/', '')]
    return card ? json(route, card) : json(route, { error: 'not found' }, 404)
  })
  await context.route('https://cards.lorcast.io/**', (route) => route.fulfill({ status: 200, contentType: 'image/png', body: PIXEL }))
  return calls
}

export async function openLorcanaSearch(page, lang) {
  await page.goto('./#/collections')
  await page.goto('./#/search')
  await page.getByRole('button', { name: /Lorcana/ }).click()
  await page.getByRole('button', { name: lang, exact: true }).click()
}

// ---------- fake TCGdex + JP price file ----------
const pkmCard = (id, localId, name, extra = {}) => ({
  id, localId, name, category: 'Pokemon', rarity: 'Common', hp: 60, types: ['Grass'], stage: 'Basic',
  variants: { normal: true, reverse: false, holo: false, firstEdition: false },
  image: `https://assets.tcgdex.net/x/${id}`, attacks: [{ cost: ['Colorless', 'Colorless'], name: 'Tackle', damage: 30 }],
  weaknesses: [{ type: 'Fire', value: '×2' }], retreat: 1, ...extra,
})
export const TCGDEX = {
  sets: {
    en: [{ id: 'sv01', name: 'Scarlet & Violet' }, { id: 'sv03.5', name: '151' }],
    ja: [{ id: 'SV8', name: '超電ブレイカー' }, { id: 'M2a', name: 'MEGAドリームex' }],
    th: [{ id: 'SV1S', name: 'สการ์เล็ต ex' }],
  },
  abbr: { SVI: [{ id: 'sv01' }], MEW: [{ id: 'sv03.5' }] },
  set: {
    'en/sv01': { id: 'sv01', name: 'Scarlet & Violet', abbreviation: { official: 'SVI' }, cards: [{ id: 'sv01-025', localId: '025', name: 'Toedscool' }] },
    'en/sv03.5': { id: 'sv03.5', name: '151', abbreviation: { official: 'MEW' }, cards: [{ id: 'sv03.5-151', localId: '151', name: 'Mew ex' }] },
    'ja/SV8': { id: 'SV8', name: '超電ブレイカー', cards: [{ id: 'SV8-025', localId: '025', name: 'ヒンバス' }] },
    'ja/M2a': { id: 'M2a', name: 'MEGAドリームex', cards: [{ id: 'M2a-001', localId: '001', name: 'カイロス' }] },
    'th/SV1S': { id: 'SV1S', name: 'สการ์เล็ต ex', cards: [{ id: 'SV1S-001', localId: '001', name: 'ซาโบเนีย' }] },
  },
  card: {
    'en/sv01-025': pkmCard('sv01-025', '025', 'Toedscool', {
      variants: { normal: true, reverse: true, holo: false, firstEdition: false },
      pricing: { tcgplayer: { normal: { marketPrice: 0.09 }, 'reverse-holofoil': { marketPrice: 0.24 } } },
    }),
    'en/sv03.5-151': pkmCard('sv03.5-151', '151', 'Mew ex', { rarity: 'Double rare', variants: { holo: true }, pricing: { tcgplayer: { holofoil: { marketPrice: 6.65 } } } }),
    'ja/SV8-025': pkmCard('SV8-025', '025', 'ヒンバス', { dexId: [349], attacks: [{ name: 'はねる', damage: 10 }] }),
    'ja/M2a-001': pkmCard('M2a-001', '001', 'メガカイロスex', { dexId: [127], image: undefined, rarity: 'None' }),
    'th/SV1S-001': pkmCard('SV1S-001', '001', 'ซาโบเนีย', { dexId: [331], abilities: [{ type: 'Ability', name: 'หนามโต้กลับ', effect: 'วางตัวนับแดเมจ 3 ตัว' }] }),
  },
  dex: { 349: 'Feebas', 127: 'Pinsir', 331: 'Cacnea' },
  jpPrices: { generatedAt: '2026-12-10T03:30:00Z', sets: { SV8: { '025': { Normal: 0.24 } } } },
}

export async function mockPokemon(context) {
  const json = (route, body, status = 200) =>
    route.fulfill({ status, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(body) })
  await context.route('**/data/pokemon-jp-prices.json', (r) => json(r, TCGDEX.jpPrices))
  await context.route('https://assets.tcgdex.net/**', (r) => r.fulfill({ status: 200, contentType: 'image/png', body: PIXEL }))
  await context.route('https://api.tcgdex.net/**', (route) => {
    const url = new URL(route.request().url())
    const [, , lang, kind, ...rest] = url.pathname.split('/') // /v2/{lang}/{kind}/{id}
    const id = decodeURIComponent(rest.join('/'))
    if (kind === 'sets' && !id) {
      const abbr = url.searchParams.get('abbreviation.official')
      return json(route, abbr ? TCGDEX.abbr[abbr] ?? [] : TCGDEX.sets[lang] ?? [])
    }
    if (kind === 'sets') return TCGDEX.set[`${lang}/${id}`] ? json(route, TCGDEX.set[`${lang}/${id}`]) : json(route, { error: 'nf' }, 404)
    if (kind === 'cards') return TCGDEX.card[`${lang}/${id}`] ? json(route, TCGDEX.card[`${lang}/${id}`]) : json(route, { error: 'nf' }, 404)
    if (kind === 'dex-ids') return TCGDEX.dex[id] ? json(route, { name: Number(id), cards: [{ name: TCGDEX.dex[id] }] }) : json(route, { error: 'nf' }, 404)
    return json(route, { error: 'nf' }, 404)
  })
}

export async function openPokemonSearch(page, lang) {
  await page.goto('./#/collections')
  await page.goto('./#/search')
  await page.getByRole('button', { name: /Pokémon/ }).click()
  await page.getByRole('button', { name: lang, exact: true }).click()
}

export async function openYugiohSearch(page, lang) {
  await page.goto('./#/collections')
  await page.goto('./#/search')
  await page.getByRole('button', { name: /Yu-Gi-Oh/ }).click()
  await page.getByRole('button', { name: lang, exact: true }).click()
}

export async function openOnePieceSearch(page, langLabel /* 'EN' | 'JP' */) {
  await page.goto('./#/collections')
  await page.goto('./#/search')
  await page.getByRole('button', { name: 'One Piece' }).click()
  await page.getByRole('button', { name: langLabel, exact: true }).click()
}
