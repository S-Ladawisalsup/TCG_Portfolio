import Icon from './Icon.jsx'
import { NAV } from './nav.js'

// Mobile only (< md)
export default function BottomNav({ route }) {
  return (
    <nav className="pb-safe fixed inset-x-0 bottom-0 z-30 border-t border-white/10 bg-neutral-950/90 backdrop-blur-lg md:hidden">
      <ul className="grid grid-cols-3">
        {NAV.map((item) => {
          const active = route.tab === item.id
          return (
            <li key={item.id}>
              <a href={`#/${item.id}`} aria-current={active ? 'page' : undefined}
                className={`flex h-16 flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors ${
                  active ? 'text-amber-400' : 'text-neutral-500 active:text-neutral-300'
                }`}>
                <span className={`grid h-8 w-14 place-items-center rounded-full transition-colors ${active ? 'bg-amber-400/15' : ''}`}>
                  <Icon name={item.icon} className="size-6" strokeWidth={active ? 2 : 1.6} />
                </span>
                {item.label}
              </a>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
