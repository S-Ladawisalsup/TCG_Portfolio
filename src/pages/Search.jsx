import { useMemo, useState } from 'react'
import PageHeader from '../components/PageHeader.jsx'
import Sheet from '../components/Sheet.jsx'
import Icon from '../components/Icon.jsx'
import CardThumb from '../components/CardThumb.jsx'
import NewCollectionForm from '../components/NewCollectionForm.jsx'
import { baht, plural } from '../components/format.js'
import { GAMES, LANGS, gameById } from '../data/games.js'
import { mockSearch } from '../data/mock.js'
import { listCollections, itemsIn, totalQty, findItem } from '../data/schema.js'
import { useStore } from '../store.jsx'

export default function Search() {
  const [gameId, setGameId] = useState(null)
  const [lang, setLang] = useState(null)
  const [query, setQuery] = useState('')
  const [adding, setAdding] = useState(null)
  const game = gameId && gameById[gameId]
  const results = useMemo(() => (gameId && lang ? mockSearch(gameId, lang, query) : []), [gameId, lang, query])

  const pickGame = (id) => {
    setGameId(id)
    const g = gameById[id]
    setLang(g.langs.length === 1 ? g.langs[0] : null)
    setQuery('')
  }

  return (
    <>
      <PageHeader title="Search" subtitle="เลือกเกม → เลือกภาษา → พิมพ์รหัสการ์ด" />

      <div className="lg:grid lg:grid-cols-[minmax(0,22rem)_1fr] lg:items-start lg:gap-6">
        <div className="lg:sticky lg:top-6">
          <Step n={1} title="Card game" done={!!game} summary={game?.name}
            onEdit={() => { setGameId(null); setLang(null); setQuery('') }}>
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-2">
              {GAMES.map((g) => (
                <button key={g.id} onClick={() => pickGame(g.id)}
                  className={`relative flex h-20 items-end overflow-hidden rounded-xl bg-gradient-to-br p-3 text-left text-sm font-bold text-white shadow-lg shadow-black/30 transition-transform active:scale-95 ${g.gradient}`}>
                  <span className="absolute -right-3 -top-3 h-16 w-12 rotate-12 rounded-md border border-white/30 bg-white/10" />
                  <span className="relative drop-shadow">{g.name}</span>
                </button>
              ))}
            </div>
          </Step>

          {game && (
            <Step n={2} title="Language" done={!!lang} summary={lang && LANGS[lang]}
              onEdit={() => { setLang(null); setQuery('') }}>
              <div className="flex flex-wrap gap-2">
                {game.langs.map((l) => (
                  <button key={l} onClick={() => setLang(l)}
                    className="flex items-center gap-2 rounded-full border border-white/15 px-4 py-2 text-sm transition-colors hover:border-amber-400/60 hover:bg-amber-400/5 active:scale-95">
                    <span className="font-mono text-xs text-neutral-500">{l}</span>{LANGS[l]}
                  </button>
                ))}
              </div>
            </Step>
          )}
        </div>

        {game && lang ? (
          <section>
            <label className="relative block">
              <span className="sr-only">Card code</span>
              <Icon name="search" className="pointer-events-none absolute left-3.5 top-1/2 size-5 -translate-y-1/2 text-neutral-500" />
              <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} autoFocus
                autoCapitalize="characters" autoCorrect="off" spellCheck={false} enterKeyHint="search"
                placeholder={`Card code, e.g. ${game.hint}`}
                className="input h-12 w-full pl-11 font-mono text-base uppercase placeholder:normal-case placeholder:font-sans" />
            </label>

            <p className="mb-2 mt-4 text-xs text-neutral-500">
              {query.trim().length < 2 ? 'พิมพ์อย่างน้อย 2 ตัวอักษร' : `${results.length} results · mock data`}
            </p>
            <ul className="divide-y divide-white/5 overflow-hidden rounded-2xl border border-white/10 bg-neutral-900/50">
              {results.map((card) => (
                <li key={card.id} className="flex items-center gap-3 p-3">
                  <CardThumb card={card} className="w-12" />
                  <div className="min-w-0 flex-1">
                    <p className="font-mono text-xs text-neutral-400">{card.code} · {card.lang}</p>
                    <p className="truncate text-sm font-medium">{card.name}</p>
                    <p className="text-xs text-neutral-500">{card.rarity} · <span className="text-amber-400">{baht(card.price)}</span></p>
                  </div>
                  <button onClick={() => setAdding(card)} aria-label={`Add ${card.code}`}
                    className="flex h-9 items-center gap-1 rounded-full bg-amber-400 px-3 text-sm font-semibold text-neutral-950 active:scale-95">
                    <Icon name="plus" className="size-4" strokeWidth={2.5} /><span className="hidden sm:inline">Add</span>
                  </button>
                </li>
              ))}
              {results.length === 0 && (
                <li className="px-4 py-10 text-center text-sm text-neutral-500">ผลการค้นหาจะแสดงที่นี่</li>
              )}
            </ul>
          </section>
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
              <p className="font-mono text-xs text-neutral-400">{card.code}</p>
              <p className="truncate text-sm font-medium">{card.name}</p>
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
