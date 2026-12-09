import { useState } from 'react'
import PageHeader from '../components/PageHeader.jsx'
import Icon from '../components/Icon.jsx'
import { dayLabel, timeOf, displayName } from '../components/format.js'
import { gameById } from '../data/games.js'
import { useStore } from '../store.jsx'
import { cardOf } from '../data/schema.js'

const FILTERS = [
  { id: 'all', label: 'All' },
  { id: 'add', label: 'Added' },
  { id: 'remove', label: 'Removed' },
]

export default function History() {
  const { data } = useStore()
  const [filter, setFilter] = useState('all')
  const items = data.history.filter((h) => filter === 'all' || h.type === filter)
  const exists = (id) => data.collections[id] && !data.collections[id].deleted

  const groups = []
  for (const h of items) {
    const label = dayLabel(h.at)
    if (groups.at(-1)?.label !== label) groups.push({ label, items: [] })
    groups.at(-1).items.push(h)
  }

  return (
    <>
      <PageHeader title="History" subtitle="ประวัติการเพิ่ม / ลบการ์ดเข้าออก collection" />

      <div className="mb-5 flex gap-2">
        {FILTERS.map((f) => {
          const count = f.id === 'all' ? data.history.length : data.history.filter((h) => h.type === f.id).length
          const active = filter === f.id
          return (
            <button key={f.id} onClick={() => setFilter(f.id)}
              className={`rounded-full border px-4 py-1.5 text-sm transition-colors ${
                active ? 'border-amber-400 bg-amber-400 font-semibold text-neutral-950' : 'border-white/15 text-neutral-300 hover:bg-white/5'}`}>
              {f.label} <span className={active ? 'text-neutral-800' : 'text-neutral-500'}>{count}</span>
            </button>
          )
        })}
      </div>

      {groups.length === 0 && (
        <div className="rounded-2xl border border-dashed border-white/15 px-6 py-14 text-center text-sm text-neutral-500">
          <Icon name="history" className="mx-auto mb-3 size-10 text-neutral-600" />
          No activity yet
        </div>
      )}

      <div className="max-w-3xl space-y-6">
        {groups.map((g) => (
          <section key={g.label}>
            <h2 className="mb-2 px-1 text-xs font-semibold uppercase tracking-wider text-neutral-500">{g.label}</h2>
            <ul className="divide-y divide-white/5 overflow-hidden rounded-2xl border border-white/10 bg-neutral-900/50">
              {g.items.map((h) => {
                const add = h.type === 'add'
                const card = cardOf(data, h.cardId)
                return (
                  <li key={h.id} className="flex items-center gap-3 px-4 py-3">
                    <span className={`grid size-9 shrink-0 place-items-center rounded-full ${
                      add ? 'bg-emerald-500/15 text-emerald-400' : 'bg-rose-500/15 text-rose-400'}`}>
                      <Icon name={add ? 'plus' : 'minus'} className="size-4" strokeWidth={2.5} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">
                        {displayName(card)}{h.qty > 1 && <span className="ml-1.5 text-neutral-400">×{h.qty}</span>}
                      </p>
                      <p className="truncate text-xs text-neutral-500">
                        <span className="font-mono">{card.code}</span> · {gameById[card.gameId]?.name ?? '—'} · {card.lang}
                      </p>
                      <p className="mt-0.5 truncate text-xs text-neutral-400">
                        {add ? 'Added to ' : 'Removed from '}
                        {exists(h.collectionId) ? (
                          <a href={`#/collections/${encodeURIComponent(h.collectionId)}`} className="text-neutral-200 underline-offset-2 hover:underline">{h.collectionName}</a>
                        ) : (
                          <span className="text-neutral-500 line-through">{h.collectionName}</span>
                        )}
                      </p>
                    </div>
                    <time className="shrink-0 self-start text-xs tabular-nums text-neutral-500">{timeOf(h.at)}</time>
                  </li>
                )
              })}
            </ul>
          </section>
        ))}
      </div>
    </>
  )
}
