import { useState } from 'react'
import PageHeader from '../components/PageHeader.jsx'
import Sheet from '../components/Sheet.jsx'
import Icon from '../components/Icon.jsx'
import CardThumb from '../components/CardThumb.jsx'
import NewCollectionForm from '../components/NewCollectionForm.jsx'
import { baht } from '../components/format.js'
import { useStore } from '../store.jsx'
import { navigate } from '../router.js'

export default function Collections() {
  const { state, createCollection, notify } = useStore()
  const [open, setOpen] = useState(false)

  return (
    <>
      <PageHeader title="Collection" subtitle="แยกเก็บการ์ดเป็นหลาย collection ได้ตามต้องการ"
        action={
          <button onClick={() => setOpen(true)} className="btn-primary" aria-label="New collection">
            <Icon name="plus" className="size-5" strokeWidth={2} />
            <span className="hidden sm:inline">New collection</span>
          </button>
        } />

      {state.collections.length === 0 ? (
        <Empty onCreate={() => setOpen(true)} />
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {state.collections.map((c) => (
            <li key={c.id}><CollectionTile collection={c} /></li>
          ))}
        </ul>
      )}

      <Sheet open={open} onClose={() => setOpen(false)} title="New collection">
        <p className="mb-3 text-sm text-neutral-400">ตั้งชื่อ collection เช่น Main Binder, For Trade, Wishlist</p>
        <NewCollectionForm autoFocus onCreate={(name) => {
          const id = createCollection(name)
          setOpen(false)
          notify(`Created “${name}”`)
          navigate(`collections/${id}`)
        }} />
      </Sheet>
    </>
  )
}

function CollectionTile({ collection: c }) {
  const value = c.cards.reduce((s, e) => s + e.card.price, 0)
  const preview = c.cards.slice(0, 3)
  return (
    <a href={`#/collections/${encodeURIComponent(c.id)}`}
      className="group flex items-center gap-4 rounded-2xl border border-white/10 bg-neutral-900/60 p-4 transition-colors hover:border-white/20 hover:bg-neutral-900 active:scale-[0.99]">
      <div className="relative h-20 w-20 shrink-0">
        {preview.length === 0 ? (
          <div className="absolute inset-y-0 left-3 grid w-14 place-items-center rounded-lg border border-dashed border-white/20 text-neutral-600">
            <Icon name="plus" className="size-5" />
          </div>
        ) : (
          preview.map((e, i) => (
            <div key={e.uid} className="absolute top-0 w-14"
              style={{ left: `${i * 10}px`, transform: `rotate(${(i - (preview.length - 1) / 2) * 8}deg)`, zIndex: i }}>
              <CardThumb card={e.card} className="w-full" />
            </div>
          ))
        )}
      </div>
      <div className="min-w-0 flex-1">
        <h2 className="truncate font-semibold">{c.name}</h2>
        <p className="mt-0.5 text-sm text-neutral-400">{c.cards.length} {c.cards.length === 1 ? 'card' : 'cards'}</p>
        <p className="mt-1 text-sm font-medium tabular-nums text-amber-400">{baht(value)}</p>
      </div>
      <Icon name="chevronRight" className="size-5 text-neutral-600 transition-transform group-hover:translate-x-0.5" />
    </a>
  )
}

function Empty({ onCreate }) {
  return (
    <div className="rounded-2xl border border-dashed border-white/15 px-6 py-14 text-center">
      <Icon name="collection" className="mx-auto size-10 text-neutral-600" />
      <p className="mt-3 font-medium">No collections yet</p>
      <p className="mt-1 text-sm text-neutral-400">สร้าง collection แรกเพื่อเริ่มเก็บการ์ด</p>
      <button onClick={onCreate} className="btn-primary mt-5">Create collection</button>
    </div>
  )
}
