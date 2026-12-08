import { useState } from 'react'
import PageHeader from '../components/PageHeader.jsx'
import Sheet from '../components/Sheet.jsx'
import Icon from '../components/Icon.jsx'
import CardThumb from '../components/CardThumb.jsx'
import { baht, dayLabel } from '../components/format.js'
import { gameById, LANGS } from '../data/games.js'
import { useStore } from '../store.jsx'
import { navigate } from '../router.js'

export default function CollectionDetail({ id }) {
  const { state, removeCard, deleteCollection, notify } = useStore()
  const [selected, setSelected] = useState(null)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const col = state.collections.find((c) => c.id === id)

  if (!col) {
    return (
      <>
        <PageHeader title="Not found" back="#/collections" />
        <p className="text-neutral-400">This collection no longer exists.</p>
      </>
    )
  }

  const value = col.cards.reduce((s, e) => s + e.card.price, 0)
  const games = new Set(col.cards.map((e) => e.card.gameId)).size

  return (
    <>
      <PageHeader title={col.name} back="#/collections"
        action={
          <button onClick={() => setConfirmDelete(true)} aria-label="Delete collection"
            className="grid size-10 place-items-center rounded-full text-neutral-400 hover:bg-white/5 hover:text-rose-400">
            <Icon name="trash" className="size-5" />
          </button>
        } />

      {/* Stats — placeholder; detailed stats come later */}
      <section className="mb-6 grid grid-cols-3 gap-2 sm:gap-3">
        <Stat label="Cards" value={col.cards.length} />
        <Stat label="Games" value={games} />
        <Stat label="Est. value" value={baht(value)} accent />
        <p className="col-span-3 rounded-xl border border-dashed border-white/10 px-3 py-2 text-center text-xs text-neutral-500">
          Detailed stats (by game, rarity, price trend) — coming soon
        </p>
      </section>

      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-sm font-semibold uppercase tracking-wider text-neutral-500">Cards</h2>
        <a href="#/search" className="flex items-center gap-1 text-sm font-medium text-amber-400">
          <Icon name="plus" className="size-4" strokeWidth={2} /> Add cards
        </a>
      </div>

      {col.cards.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-white/15 px-6 py-12 text-center">
          <p className="font-medium">No cards in this collection</p>
          <p className="mt-1 text-sm text-neutral-400">ค้นหาการ์ดจากเมนู Search แล้วกด Add</p>
          <a href="#/search" className="btn-primary mt-5">Search cards</a>
        </div>
      ) : (
        <ul className="grid grid-cols-3 gap-x-3 gap-y-5 sm:grid-cols-4 lg:grid-cols-6">
          {col.cards.map((e) => (
            <li key={e.uid}>
              <button onClick={() => setSelected(e)} className="w-full text-left transition-transform active:scale-95 md:hover:-translate-y-1">
                <CardThumb card={e.card} className="w-full" />
                <p className="mt-2 truncate font-mono text-[11px] text-neutral-400">{e.card.code}</p>
                <p className="truncate text-xs font-medium">{e.card.name}</p>
              </button>
            </li>
          ))}
        </ul>
      )}

      <Sheet open={!!selected} onClose={() => setSelected(null)} title="Card details">
        {selected && (
          <>
            <div className="flex gap-4">
              <CardThumb card={selected.card} className="w-28" />
              <dl className="grid min-w-0 flex-1 grid-cols-[auto_1fr] content-start gap-x-3 gap-y-1.5 text-sm">
                <dt className="text-neutral-500">Name</dt><dd className="truncate">{selected.card.name}</dd>
                <dt className="text-neutral-500">Code</dt><dd className="font-mono">{selected.card.code}</dd>
                <dt className="text-neutral-500">Game</dt><dd>{gameById[selected.card.gameId].name}</dd>
                <dt className="text-neutral-500">Lang</dt><dd>{LANGS[selected.card.lang]}</dd>
                <dt className="text-neutral-500">Rarity</dt><dd>{selected.card.rarity}</dd>
                <dt className="text-neutral-500">Price</dt><dd className="text-amber-400">{baht(selected.card.price)}</dd>
                <dt className="text-neutral-500">Added</dt><dd>{dayLabel(selected.addedAt)}</dd>
              </dl>
            </div>
            <button onClick={() => {
              removeCard(col.id, selected.uid)
              notify(`Removed from ${col.name}`)
              setSelected(null)
            }} className="btn-danger mt-5 w-full">
              <Icon name="minus" className="size-5" strokeWidth={2} /> Remove from collection
            </button>
          </>
        )}
      </Sheet>

      <Sheet open={confirmDelete} onClose={() => setConfirmDelete(false)} title="Delete collection?">
        <p className="text-sm text-neutral-400">
          “{col.name}” and its {col.cards.length} cards will be removed. History is kept.
        </p>
        <div className="mt-5 grid grid-cols-2 gap-2">
          <button onClick={() => setConfirmDelete(false)} className="btn-secondary">Cancel</button>
          <button onClick={() => {
            deleteCollection(col.id)
            notify(`Deleted “${col.name}”`)
            navigate('collections')
          }} className="btn-danger">Delete</button>
        </div>
      </Sheet>
    </>
  )
}

function Stat({ label, value, accent }) {
  return (
    <div className="rounded-xl border border-white/10 bg-neutral-900/60 px-3 py-3">
      <p className="text-[11px] uppercase tracking-wider text-neutral-500">{label}</p>
      <p className={`mt-1 truncate text-lg font-semibold tabular-nums sm:text-xl ${accent ? 'text-amber-400' : ''}`}>{value}</p>
    </div>
  )
}
