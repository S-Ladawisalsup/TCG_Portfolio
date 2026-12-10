import { useEffect, useState } from 'react'
import PageHeader from '../components/PageHeader.jsx'
import Sheet from '../components/Sheet.jsx'
import Icon from '../components/Icon.jsx'
import CardThumb from '../components/CardThumb.jsx'
import Flag from '../components/Flag.jsx'
import MarketLinks from '../components/MarketLinks.jsx'
import NewCollectionForm from '../components/NewCollectionForm.jsx'
import { money, plural, displayName } from '../components/format.js'
import { usePrice } from '../components/usePrice.js'
import { GAMES, LANGS, gameById } from '../data/games.js'
import { listCollections, itemsIn, totalQty, findItem } from '../data/schema.js'
import { cnDataDate } from '../api/onepiece.js'
import { SEARCH_APIS } from '../api/games.js'
import { useStore } from '../store.jsx'

const CONNECTED = { onepiece: true, yugioh: true, lorcana: true, pokemon: true }

export default function Search() {
  const [gameId, setGameId] = useState(null)
  const [lang, setLang] = useState(null)
  const [adding, setAdding] = useState(null)
  const game = gameId && gameById[gameId]

  const pickGame = (id) => {
    setGameId(id)
    const g = gameById[id]
    setLang(g.langs.length === 1 ? g.langs[0] : null)
  }

  return (
    <>
      <PageHeader title="Search" subtitle="เลือกเกม → เลือกภาษา → พิมพ์รหัสการ์ด" />

      <div className="lg:grid lg:grid-cols-[minmax(0,22rem)_1fr] lg:items-start lg:gap-6">
        <div className="lg:sticky lg:top-6">
          <Step n={1} title="Card game" done={!!game} summary={game?.name}
            onEdit={() => { setGameId(null); setLang(null) }}>
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-2">
              {GAMES.map((g) => (
                <GameTile key={g.id} game={g} onClick={() => pickGame(g.id)} />
              ))}
            </div>
          </Step>

          {game && (
            <Step n={2} title="Language" done={!!lang} onEdit={() => setLang(null)}
              summary={lang && <span className="inline-flex items-center gap-1.5 align-middle"><Flag code={lang} className="h-3.5 w-5" />{lang}</span>}>
              <div className="flex flex-wrap gap-2">
                {game.langs.map((l) => (
                  <button key={l} onClick={() => setLang(l)} title={LANGS[l]}
                    className="flex h-11 items-center gap-2.5 rounded-xl border border-white/15 bg-white/[0.03] px-4 text-sm font-semibold tracking-wide transition-colors hover:border-amber-400/60 hover:bg-amber-400/5 active:scale-95">
                    <Flag code={l} className="h-4 w-6" />
                    {l}
                  </button>
                ))}
              </div>
              {CONNECTED[gameId] && (
                <p className="mt-3 text-xs text-neutral-500">
                  ข้อความบนการ์ดแสดงเป็นภาษาอังกฤษเสมอ ภาษาที่เลือกมีผลกับรูปการ์ดและราคา
                  {gameId === 'yugioh' && ' · รหัสการ์ด Yu-Gi-Oh! ต่างกันในแต่ละภาษา ให้พิมพ์รหัสที่อยู่บนการ์ด (เช่น LOB-EN001, SD5-JP001, SD5-KR001)'}
                  {gameId === 'pokemon' && ' · พิมพ์ชุด-เลขการ์ด ตามที่พิมพ์มุมล่างการ์ด เช่น EN: SVI-025 · JP/TH: SV8-025 · การ์ด JP/TH ใช้ชื่ออังกฤษจาก Pokédex ส่วนข้อความท่าโจมตียังเป็นภาษาต้นฉบับ'}
                  {gameId === 'lorcana' && ' · พิมพ์ชุด-เลขการ์ด เช่น 1-115 (บนการ์ดพิมพ์ว่า 115/204 · EN · 1) · JP: มีรูปการ์ดญี่ปุ่นเฉพาะชุด 11 ขึ้นไป'}
                </p>
              )}
            </Step>
          )}
        </div>

        {game && lang ? (
          CONNECTED[gameId]
            ? <CardSearch key={`${gameId}:${lang}`} gameId={gameId} lang={lang} onAdd={setAdding} />
            : <NotConnected game={game} />
        ) : (
          <div className="hidden rounded-2xl border border-dashed border-white/10 px-6 py-24 text-center text-sm text-neutral-500 lg:block">
            เลือกเกมและภาษาก่อน แล้วช่องค้นหาจะแสดงที่นี่
          </div>
        )}
      </div>

      <AddToCollectionSheet card={adding} onClose={() => setAdding(null)} />
    </>
  )
}

function GameTile({ game, onClick }) {
  const [artFailed, setArtFailed] = useState(false)
  return (
    <button onClick={onClick}
      className={`group relative flex h-24 items-end overflow-hidden rounded-xl bg-gradient-to-br p-3 text-left text-white shadow-lg shadow-black/30 ring-1 ring-white/10 transition-transform active:scale-95 ${game.gradient}`}>
      {game.art && !artFailed && (
        <img src={game.art.src} alt="" loading="lazy" decoding="async" referrerPolicy="no-referrer"
          onError={() => setArtFailed(true)} style={{ objectPosition: game.art.position }}
          className="absolute inset-0 size-full object-cover transition-transform duration-500 group-hover:scale-110" />
      )}
      {/* readability: darken the bottom, keep a strip of the game's colour */}
      <span className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/35 to-black/0" />
      <span className={`absolute inset-x-0 bottom-0 h-1 bg-gradient-to-r ${game.gradient}`} />
      <span className="relative text-sm font-bold drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)]">{game.name}</span>
      {!CONNECTED[game.id] && (
        <span className="absolute right-2 top-2 rounded-full bg-black/60 px-1.5 py-0.5 text-[10px] font-medium backdrop-blur-sm">Soon</span>
      )}
    </button>
  )
}

function NotConnected({ game }) {
  return (
    <div className="rounded-2xl border border-dashed border-white/15 px-6 py-12 text-center">
      <p className="font-medium">{game.name} — coming soon</p>
      <p className="mt-1 text-sm text-neutral-400">ยังไม่ได้เชื่อมต่อฐานข้อมูลการ์ดของเกมนี้</p>
    </div>
  )
}

// ---------------- Live card search (any connected game) ----------------
function CardSearch({ gameId, lang, onAdd }) {
  const api = SEARCH_APIS[gameId]
  const [query, setQuery] = useState('')
  const [index, setIndex] = useState({ status: 'loading', error: null })
  const [retry, setRetry] = useState(0)
  const [results, setResults] = useState([])
  const [searching, setSearching] = useState(false)
  const [searchedCode, setSearchedCode] = useState(null) // last code whose lookup finished
  const [searchError, setSearchError] = useState(null)
  const [searchRetry, setSearchRetry] = useState(0)
  const [prices, setPrices] = useState({ status: 'idle', map: null })
  const [detail, setDetail] = useState(null)
  const { price, rates } = usePrice()
  const code = api.parse(query)
  const complete = api.isComplete(code)

  // Download (or read cached) card lists
  useEffect(() => {
    let alive = true
    setIndex({ status: 'loading', error: null })
    Promise.resolve(api.prepare(lang))
      .then(() => alive && setIndex({ status: 'ready', error: null }))
      .catch((e) => alive && setIndex({ status: 'error', error: e.message }))
    return () => { alive = false }
  }, [api, lang, retry])

  // Exact-match lookup (debounced when it needs the network)
  useEffect(() => {
    setSearchError(null)
    if (index.status !== 'ready' || !complete) {
      setResults([])
      setSearching(false)
      return
    }
    let alive = true
    setSearching(true)
    setResults([])
    const run = () => api.search(lang, code)
      .then((r) => alive && setResults(r))
      .catch((e) => { if (alive) { setResults([]); setSearchError(e.message) } })
      .finally(() => { if (alive) { setSearching(false); setSearchedCode(code) } })
    const t = setTimeout(run, api.remote(lang) ? 350 : 0)
    return () => { alive = false; clearTimeout(t) }
  }, [api, index.status, lang, code, complete, searchRetry])

  // Prices fetched separately (One Piece EN)
  useEffect(() => {
    const p = results.length ? api.prices(lang, results) : null
    if (!p) {
      setPrices({ status: 'idle', map: null })
      return
    }
    let alive = true
    setPrices({ status: 'loading', map: null })
    p.then((map) => alive && setPrices({ status: 'done', map }))
      .catch(() => alive && setPrices({ status: 'error', map: null }))
    return () => { alive = false }
  }, [api, lang, results])

  const withPrice = (card) => ({ ...card, price: api.priceFor(card, prices.map) })
  const priceText = (card) => (prices.status === 'loading' ? '…' : price(api.priceFor(card, prices.map), card.currency))
  const priceSource = api.priceSource(lang)
  const pending = complete && (searching || searchedCode !== code)

  return (
    <section>
      <label className="relative block">
        <span className="sr-only">Card code</span>
        <Icon name="search" className="pointer-events-none absolute left-3.5 top-1/2 size-5 -translate-y-1/2 text-neutral-500" />
        <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} autoFocus
          autoCapitalize="characters" autoCorrect="off" spellCheck={false} enterKeyHint="search"
          placeholder={api.placeholder(lang)}
          className="input h-12 w-full pl-11 font-mono text-base uppercase placeholder:normal-case placeholder:font-sans" />
      </label>

      <p className="mb-2 mt-4 min-h-4 text-xs text-neutral-500" data-testid="search-status">
        {index.status === 'loading' && `กำลังโหลดรายการการ์ด… (ครั้งแรกเท่านั้น ประมาณ ${api.loadingSize(lang)})`}
        {index.status === 'ready' && (!code || !complete) && `พิมพ์รหัสการ์ดให้ครบ เช่น ${api.examples(lang)}`}
        {index.status === 'ready' && pending && 'กำลังค้นหา…'}
        {index.status === 'ready' && complete && !pending && results.length > 0 &&
          `${plural(results.length, 'version')} · ${results.every((r) => r.noLocalImage) ? `ยังไม่มีรูปการ์ด ${lang}` : `รูปการ์ด ${lang}`} · ${priceSource ?? 'ราคา: ยังไม่มีข้อมูล'}`}
      </p>

      {index.status === 'error' && (
        <div className="rounded-2xl border border-rose-500/30 bg-rose-500/5 px-4 py-6 text-center text-sm" role="alert">
          <p className="text-rose-300">{index.error}</p>
          <button onClick={() => setRetry((n) => n + 1)} className="btn-secondary mt-3 h-10">Try again</button>
        </div>
      )}

      {index.status === 'ready' && searchError && (
        <div className="rounded-2xl border border-rose-500/30 bg-rose-500/5 px-4 py-6 text-center text-sm" role="alert">
          <p className="text-rose-300">{searchError}</p>
          <button onClick={() => setSearchRetry((n) => n + 1)} className="btn-secondary mt-3 h-10">Try again</button>
        </div>
      )}

      {index.status === 'ready' && code && !pending && !searchError && results.length === 0 && (complete || !api.remote(lang)) && (
        <div className="rounded-2xl border border-dashed border-white/15 px-6 py-10 text-center text-sm">
          <p className="font-medium">ไม่พบการ์ดรหัส <span className="font-mono">{code}</span></p>
          <p className="mt-1 text-neutral-500">ค้นหาแบบรหัสตรงทุกตัวอักษร (exact match) เช่น {api.examples(lang).split(',')[0]}</p>
        </div>
      )}

      {results.length > 0 && (
        <ul className="divide-y divide-white/5 overflow-hidden rounded-2xl border border-white/10 bg-neutral-900/50">
          {results.map((card) => (
            <li key={card.id} className="flex items-center gap-3 p-3">
              <button onClick={() => setDetail(withPrice(card))} className="flex min-w-0 flex-1 items-center gap-3 text-left"
                aria-label={`Details ${card.variantId}`}>
                <CardThumb card={card} className="w-14" />
                <div className="min-w-0 flex-1">
                  <p className="font-mono text-xs text-neutral-400">{card.code} · {card.variant}</p>
                  <p className="truncate text-sm font-medium">{displayName(card)}</p>
                  {!card.name && <p className="text-xs text-amber-400/80">Not released in English yet</p>}
                  {card.noLocalImage && <p className="text-xs text-amber-400/80">ยังไม่มีรูปการ์ด {card.lang}</p>}
                  <p className="text-xs text-neutral-500">
                    {card.rarity}{card.category ? ` · ${card.category}` : ''} ·{' '}
                    <span className="text-amber-400" data-testid="price">{priceText(card)}</span>
                  </p>
                </div>
              </button>
              <button onClick={() => onAdd(withPrice(card))} aria-label={`Add ${card.variantId}`}
                className="flex h-9 shrink-0 items-center gap-1 rounded-full bg-amber-400 px-3 text-sm font-semibold text-neutral-950 active:scale-95">
                <Icon name="plus" className="size-4" strokeWidth={2.5} /><span className="hidden sm:inline">Add</span>
              </button>
            </li>
          ))}
        </ul>
      )}

      <p className="mt-6 text-[11px] leading-relaxed text-neutral-600">
        {gameId === 'onepiece' ? (
          <>
            Card data: <a className="underline" href="https://github.com/buhbbl/punk-records" target="_blank" rel="noreferrer">punk-records</a>
            {' '}(official site data) · Prices: <a className="underline" href="https://optcgapi.com" target="_blank" rel="noreferrer">optcgapi.com</a>
            {lang === 'CN' && <CnSource />}
            {' '}· © Eiichiro Oda/Shueisha, Toei Animation, Bandai
          </>
        ) : gameId === 'pokemon' ? (
          <>
            Cards &amp; images: <a className="underline" href="https://tcgdex.dev" target="_blank" rel="noreferrer">TCGdex</a>
            {' '}· Prices: TCGplayer{lang === 'JP' && <> (Japan, via <a className="underline" href="https://tcgcsv.com" target="_blank" rel="noreferrer">tcgcsv</a>)</>}
            {' '}· © Pokémon / Nintendo / Creatures / GAME FREAK
          </>
        ) : gameId === 'lorcana' ? (
          <>
            Card data, EN images &amp; prices: <a className="underline" href="https://lorcast.com" target="_blank" rel="noreferrer">Lorcast</a>
            {lang === 'JP' && <>{' '}· JP images: <a className="underline" href="https://www.takaratomy.co.jp/products/disneylorcana/cardlist/" target="_blank" rel="noreferrer">Takara Tomy</a> (sets 11+)</>}
            {' '}· © Disney, Ravensburger
          </>
        ) : (
          <>
            Card data &amp; prices: <a className="underline" href="https://ygoprodeck.com" target="_blank" rel="noreferrer">YGOPRODeck</a>
            {' '}· Card scans &amp; JP/KR codes: <a className="underline" href="https://yugipedia.com" target="_blank" rel="noreferrer">Yugipedia</a>
            {' '}· © Konami
          </>
        )}
        {rates?.thbPer?.USD && (
          <span className="block" data-testid="fx-rate">
            1 USD = ฿{rates.thbPer.USD.toFixed(2)} · {rates.source}{rates.date ? ` · ${rates.date}` : ''}
          </span>
        )}
      </p>

      <CardDetailSheet api={api} card={detail} onClose={() => setDetail(null)}
        onAdd={(c) => { setDetail(null); onAdd(c) }} />
    </section>
  )
}

function CnSource() {
  const [date, setDate] = useState(null)
  useEffect(() => { cnDataDate().then(setDate) }, [])
  return (
    <>
      {' '}· CN images: <a className="underline" href="https://www.onepiece-cardgame.cn/" target="_blank" rel="noreferrer">onepiece-cardgame.cn</a>
      {date && <span data-testid="cn-date"> (updated {date.slice(0, 10)})</span>}
    </>
  )
}

function CardDetailSheet({ api, card, onClose, onAdd }) {
  const [effect, setEffect] = useState({ status: 'idle', data: null })
  const { price } = usePrice()

  useEffect(() => {
    if (!card) return
    let alive = true
    setEffect({ status: 'loading', data: null })
    Promise.resolve(api.effect(card))
      .then((data) => alive && setEffect({ status: 'done', data }))
      .catch(() => alive && setEffect({ status: 'error', data: null }))
    return () => { alive = false }
  }, [api, card])

  const rows = card ? api.detailRows(card) : []

  return (
    <Sheet open={!!card} onClose={onClose} title="Card details">
      {card && (
        <>
          <CardThumb card={card} className="mx-auto w-48 sm:w-56" size="large" />
          <div className="mt-4 text-center">
            <p className="text-lg font-semibold">{displayName(card)}</p>
            <p className="font-mono text-xs text-neutral-400">{card.code} · {card.variant} · {card.noLocalImage ? `no ${card.lang} image` : `${card.lang} image`}</p>
            <p className="mt-1 text-xl font-semibold text-amber-400" data-testid="detail-price">{price(card.price, card.currency)}</p>
            {card.price != null && <p className="text-xs text-neutral-500">{money(card.price, card.currency)} · {api.priceNote}</p>}
          </div>

          {card.name ? (
            <>
              <dl className="mt-4 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 rounded-xl bg-white/5 p-3 text-sm">
                {rows.map(([k, v]) => (
                  <div key={k} className="contents"><dt className="text-neutral-500">{k}</dt><dd>{v}</dd></div>
                ))}
              </dl>
              <div className="mt-3 rounded-xl bg-white/5 p-3 text-sm leading-relaxed" data-testid="effect">
                {effect.status === 'loading' && <span className="text-neutral-500">Loading effect…</span>}
                {effect.status === 'error' && <span className="text-neutral-500">Could not load effect text</span>}
                {effect.status === 'done' && (
                  <>
                    <p className="whitespace-pre-line">{effect.data?.effect ?? '—'}</p>
                    {effect.data?.trigger && <p className="mt-2 text-neutral-300"><b>Trigger</b> {effect.data.trigger}</p>}
                  </>
                )}
              </div>
            </>
          ) : (
            <p className="mt-4 rounded-xl bg-white/5 p-3 text-sm text-neutral-400">
              This card is not released in English yet, so English text is not available.
            </p>
          )}

          <MarketLinks card={card} />

          <button onClick={() => onAdd(card)} className="btn-primary mt-4 h-11 w-full">
            <Icon name="plus" className="size-5" strokeWidth={2} /> Add to collection
          </button>
        </>
      )}
    </Sheet>
  )
}

function Step({ n, title, done, summary, onEdit, children }) {
  return (
    <section className="mb-3 rounded-2xl border border-white/10 bg-neutral-900/50 p-4">
      <div className="flex items-center gap-3">
        <span className={`grid size-7 shrink-0 place-items-center rounded-full text-xs font-bold ${
          done ? 'bg-amber-400 text-neutral-950' : 'bg-white/10 text-neutral-300'}`}>
          {done ? <Icon name="check" className="size-4" strokeWidth={3} /> : n}
        </span>
        <h2 className="min-w-0 flex-1 truncate text-sm text-neutral-400">
          {title}
          {done && <span className="ml-2 font-semibold text-neutral-100">{summary}</span>}
        </h2>
        {done && <button onClick={onEdit} className="text-sm font-medium text-amber-400">Change</button>}
      </div>
      {!done && <div className="mt-4">{children}</div>}
    </section>
  )
}

function AddToCollectionSheet({ card, onClose }) {
  const { data, changeQty, createCollection, notify } = useStore()
  const add = (id, name) => {
    changeQty(id, card, 1)
    notify(`Added to ${name}`)
    onClose()
  }
  return (
    <Sheet open={!!card} onClose={onClose} title="Add to collection">
      {card && (
        <>
          <div className="mb-4 flex items-center gap-3 rounded-xl bg-white/5 p-3">
            <CardThumb card={card} className="w-10" />
            <div className="min-w-0">
              <p className="font-mono text-xs text-neutral-400">{card.code}{card.variant ? ` · ${card.variant}` : ''} · {card.lang}</p>
              <p className="truncate text-sm font-medium">{displayName(card)}</p>
            </div>
          </div>
          <ul className="mb-4 space-y-1.5">
            {listCollections(data).map((c) => {
              const owned = findItem(data, c.id, card.id)
              const ownedQty = owned && !owned.deleted ? owned.qty : 0
              return (
                <li key={c.id}>
                  <button onClick={() => add(c.id, c.name)}
                    className="flex w-full items-center justify-between rounded-xl border border-white/10 px-4 py-3 text-left text-sm transition-colors hover:border-amber-400/50 hover:bg-amber-400/5 active:scale-[0.99]">
                    <span className="truncate font-medium">{c.name}</span>
                    <span className="ml-3 shrink-0 text-xs text-neutral-500">
                      {ownedQty > 0 && <span className="mr-2 font-semibold text-amber-400">has ×{ownedQty}</span>}
                      {plural(totalQty(itemsIn(data, c.id)), 'card')}
                    </span>
                  </button>
                </li>
              )
            })}
          </ul>
          <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-neutral-500">Or create new</p>
          <NewCollectionForm label="Create & add" onCreate={(name) => add(createCollection(name), name)} />
        </>
      )}
    </Sheet>
  )
}
