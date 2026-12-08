import Icon from './Icon.jsx'
import { NAV } from './nav.js'
import { useStore } from '../store.jsx'

// md (tablet): 80px icon rail · lg (desktop): 256px sidebar with labels + collection shortcuts
export default function Sidebar({ route }) {
  const { state } = useStore()
  return (
    <aside className="fixed inset-y-0 left-0 z-30 hidden w-20 flex-col border-r border-white/10 bg-neutral-900/40 md:flex lg:w-64">
      <div className="flex h-16 items-center justify-center gap-3 px-5 lg:justify-start">
        <Logo />
        <span className="hidden text-base font-semibold tracking-tight lg:inline">TCG Portfolio</span>
      </div>

      <nav className="mt-2 flex flex-col gap-1 px-3">
        {NAV.map((item) => {
          const active = route.tab === item.id
          return (
            <a key={item.id} href={`#/${item.id}`} title={item.label} aria-current={active ? 'page' : undefined}
              className={`group flex h-11 items-center justify-center gap-3 rounded-xl px-3 text-sm font-medium transition-colors lg:justify-start ${
                active ? 'bg-amber-400/10 text-amber-400' : 'text-neutral-400 hover:bg-white/5 hover:text-neutral-100'
              }`}>
              <Icon name={item.icon} className="size-6 shrink-0" strokeWidth={active ? 2 : 1.6} />
              <span className="hidden lg:inline">{item.label}</span>
            </a>
          )
        })}
      </nav>

      <div className="mt-8 hidden min-h-0 flex-1 flex-col px-3 lg:flex">
        <div className="mb-2 flex items-center justify-between px-3">
          <span className="text-xs font-semibold uppercase tracking-wider text-neutral-500">My collections</span>
          <a href="#/collections" className="text-xs text-neutral-500 hover:text-neutral-300">All</a>
        </div>
        <ul className="-mx-1 flex-1 overflow-y-auto px-1">
          {state.collections.map((c) => {
            const active = route.tab === 'collections' && route.id === c.id
            return (
              <li key={c.id}>
                <a href={`#/collections/${encodeURIComponent(c.id)}`}
                  className={`flex items-center justify-between rounded-lg px-3 py-2 text-sm transition-colors ${
                    active ? 'bg-white/10 text-neutral-100' : 'text-neutral-400 hover:bg-white/5 hover:text-neutral-200'
                  }`}>
                  <span className="truncate">{c.name}</span>
                  <span className="ml-2 text-xs tabular-nums text-neutral-500">{c.cards.length}</span>
                </a>
              </li>
            )
          })}
        </ul>
      </div>

      <div className="mt-auto hidden border-t border-white/10 p-4 text-xs text-neutral-600 lg:block">Mock data · v0.1</div>
    </aside>
  )
}

export function Logo() {
  return (
    <span className="relative grid size-9 shrink-0 place-items-center">
      <span className="absolute h-8 w-6 -rotate-12 rounded-md bg-amber-400/40" />
      <span className="absolute h-8 w-6 rotate-6 rounded-md bg-amber-400" />
    </span>
  )
}
