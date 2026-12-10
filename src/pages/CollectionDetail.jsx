import { useState } from 'react'
import PageHeader from '../components/PageHeader.jsx'
import Sheet from '../components/Sheet.jsx'
import Icon from '../components/Icon.jsx'
import CardThumb from '../components/CardThumb.jsx'
import MarketLinks from '../components/MarketLinks.jsx'
import { money, dayLabel, displayName } from '../components/format.js'
import { usePrice } from '../components/usePrice.js'
import { gameById, LANGS } from '../data/games.js'
import { itemsIn, totalQty, totalValue, cardOf } from '../data/schema.js'
import { useStore } from '../store.jsx'
import { navigate } from '../router.js'

export default function CollectionDetail({ id }) {
  const { data, changeQty, deleteCollection, notify } = useStore()
  const [selectedId, setSelectedId] = useState(null)
  const { price, total } = usePrice()
  const [confirmDelete, setConfirmDelete] = useState(false)
  const col = data.collections[id]

  if (!col || col.deleted) {
    return (
      <>
        <PageHeader title="Not found" back="#/collections" />
        <p className="text-neutral-400">This collection no longer exists.</p>
      </>
    )
  }

  const items = itemsIn(data, col.id)
  const games = new Set(items.map((i) => data.cards[i.cardId]?.gameId)).size
  const selected = selectedId && data.items[selectedId]
  const selectedCard = selected && cardOf(data, selected.cardId)
  const sheetOpen = !!selected && !selected.deleted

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
        <Stat label="Cards" value={totalQty(items)} />
        <Stat label="Games" value={games} />
        <Stat label="Est. value" value={total(totalValue(data, items))} accent />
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

      {items.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-white/15 px-6 py-12 text-center">
          <p className="font-medium">No cards in this collection</p>
          <p className="mt-1 text-sm text-neutral-400">ค้นหาการ์ดจากเมนู Search แล้วกด Add</p>
          <a href="#/search" className="btn-primary mt-5">Search cards</a>
        </div>
      ) : (
        <ul className="grid grid-cols-3 gap-x-3 gap-y-5 sm:grid-cols-4 lg:grid-cols-6">
          {items.map((item) => {
            const card = cardOf(data, item.cardId)
            return (
              <li key={item.id}>
                <button onClick={() => setSelectedId(item.id)} aria-label={`${card.code} ×${item.qty}`}
                  className="w-full text-left transition-transform active:scale-95 md:hover:-translate-y-1">
                  <div className="relative">
                    <CardThumb card={card} className="w-full" />
                    {item.qty > 1 && (
                      <span className="absolute -right-1.5 -top-1.5 rounded-full bg-amber-400 px-1.5 py-0.5 text-[11px] font-bold text-neutral-950 shadow">
                        ×{item.qty}
                      </span>
                    )}
                  </div>
                  <p className="mt-2 truncate font-mono text-[11px] text-neutral-400">{card.code}</p>
                  <p className="truncate text-xs font-medium">{displayName(card)}</p>
                  {card.variant && card.variant !== 'Normal' && <p className="truncate text-[11px] text-neutral-500">{card.variant}</p>}
                </button>
              </li>
            )
          })}
        </ul>
      )}

      <Sheet open={sheetOpen} onClose={() => setSelectedId(null)} title="Card details">
        {sheetOpen && (
          <>
            <div className="flex gap-4">
              <CardThumb card={selectedCard} className="w-28" size="large" />
              <dl className="grid min-w-0 flex-1 grid-cols-[auto_1fr] content-start gap-x-3 gap-y-1.5 text-sm">
                <dt className="text-neutral-500">Name</dt><dd className="truncate">{displayName(selectedCard)}</dd>
                <dt className="text-neutral-500">Code</dt><dd className="font-mono">{selectedCard.code}</dd>
                {selectedCard.variant && <><dt className="text-neutral-500">Version</dt><dd>{selectedCard.variant}</dd></>}
                <dt className="text-neutral-500">Game</dt><dd>{gameById[selectedCard.gameId]?.name ?? '—'}</dd>
                <dt className="text-neutral-500">Lang</dt><dd>{LANGS[selectedCard.lang] ?? selectedCard.lang}</dd>
                <dt className="text-neutral-500">Rarity</dt><dd>{selectedCard.rarity}</dd>
                <dt className="text-neutral-500">Price</dt><dd className="text-amber-400">{price(selectedCard.price, selectedCard.currency)}
                  {selectedCard.price != null && <span className="ml-1.5 text-xs text-neutral-500">({money(selectedCard.price, selectedCard.currency)})</span>}</dd>
                <dt className="text-neutral-500">Added</dt><dd>{dayLabel(selected.addedAt)}</dd>
              </dl>
            </div>

            <MarketLinks card={selectedCard} />

            <div className="mt-5 flex items-center justify-between rounded-xl border border-white/10 p-2">
              <span className="pl-2 text-sm text-neutral-400">Quantity</span>
              <div className="flex items-center gap-1">
                <button onClick={() => changeQty(col.id, selectedCard, -1)} aria-label="Decrease quantity"
                  className="grid size-10 place-items-center rounded-full bg-white/5 active:scale-95">
                  <Icon name="minus" className="size-5" strokeWidth={2} />
                </button>
                <span className="w-10 text-center text-lg font-semibold tabular-nums" aria-live="polite">{selected.qty}</span>
                <button onClick={() => changeQty(col.id, selectedCard, 1)} aria-label="Increase quantity"
                  className="grid size-10 place-items-center rounded-full bg-white/5 active:scale-95">
                  <Icon name="plus" className="size-5" strokeWidth={2} />
                </button>
              </div>
            </div>

            <button onClick={() => {
              changeQty(col.id, selectedCard, -selected.qty)
              notify(`Removed from ${col.name}`)
              setSelectedId(null)
            }} className="btn-danger mt-3 w-full">
              <Icon name="trash" className="size-5" /> Remove from collection
            </button>
          </>
        )}
      </Sheet>

      <Sheet open={confirmDelete} onClose={() => setConfirmDelete(false)} title="Delete collection?">
        <p className="text-sm text-neutral-400">
          “{col.name}” and its {totalQty(items)} cards will be removed. History is kept.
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
