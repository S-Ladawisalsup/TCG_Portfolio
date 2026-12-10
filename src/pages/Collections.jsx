import { useState } from 'react'
import PageHeader from '../components/PageHeader.jsx'
import Sheet from '../components/Sheet.jsx'
import Icon from '../components/Icon.jsx'
import CardThumb from '../components/CardThumb.jsx'
import NewCollectionForm from '../components/NewCollectionForm.jsx'
import { SyncDot } from '../components/SyncStatus.jsx'
import { plural } from '../components/format.js'
import { usePrice } from '../components/usePrice.js'
import { listCollections, itemsIn, totalQty, totalValue, cardOf } from '../data/schema.js'
import { useStore } from '../store.jsx'
import { navigate } from '../router.js'

export default function Collections() {
  const { data, sync, createCollection, notify } = useStore()
  const [open, setOpen] = useState(false)
  const collections = listCollections(data)

  return (
    <>
      <PageHeader title="Collection" subtitle="แยกเก็บการ์ดเป็นหลาย collection ได้ตามต้องการ"
        action={
          <div className="flex items-center gap-1">
            {/* Settings lives in the sidebar on desktop */}
            <a href="#/settings" aria-label="Settings"
              className="relative grid size-10 place-items-center rounded-full text-neutral-400 hover:bg-white/5 md:hidden">
              <Icon name="cog" className="size-6" />
              <SyncDot status={sync.status} className="absolute right-2 top-2 ring-2 ring-neutral-950" />
            </a>
            <button onClick={() => setOpen(true)} className="btn-primary" aria-label="New collection">
              <Icon name="plus" className="size-5" strokeWidth={2} />
              <span className="hidden sm:inline">New collection</span>
            </button>
          </div>
        } />

      {collections.length === 0 ? (
        <Empty onCreate={() => setOpen(true)} />
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {collections.map((c) => (
            <li key={c.id}><CollectionTile data={data} collection={c} /></li>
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

function CollectionTile({ data, collection: c }) {
  const { total } = usePrice()
  const items = itemsIn(data, c.id)
  const preview = items.slice(0, 3)
  return (
    <a href={`#/collections/${encodeURIComponent(c.id)}`}
      className="group flex items-center gap-4 rounded-2xl border border-white/10 bg-neutral-900/60 p-4 transition-colors hover:border-white/20 hover:bg-neutral-900 active:scale-[0.99]">
      <div className="relative h-20 w-20 shrink-0">
        {preview.length === 0 ? (
          <div className="absolute inset-y-0 left-3 grid w-14 place-items-center rounded-lg border border-dashed border-white/20 text-neutral-600">
            <Icon name="plus" className="size-5" />
          </div>
        ) : (
          preview.map((item, i) => (
            <div key={item.id} className="absolute top-0 w-14"
              style={{ left: `${i * 10}px`, transform: `rotate(${(i - (preview.length - 1) / 2) * 8}deg)`, zIndex: i }}>
              <CardThumb card={cardOf(data, item.cardId)} className="w-full" />
            </div>
          ))
        )}
      </div>
      <div className="min-w-0 flex-1">
        <h2 className="truncate font-semibold">{c.name}</h2>
        <p className="mt-0.5 text-sm text-neutral-400">{plural(totalQty(items), 'card')}</p>
        <p className="mt-1 text-sm font-medium tabular-nums text-amber-400">{total(totalValue(data, items))}</p>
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
      <div className="mt-5 flex flex-wrap justify-center gap-2">
        <button onClick={onCreate} className="btn-primary">Create collection</button>
        <a href="#/settings" className="btn-secondary h-10">Connect sync / import</a>
      </div>
    </div>
  )
}
