import { useState } from 'react'
import Header from './components/Header.jsx'
import BottomNav from './components/BottomNav.jsx'
import Card from './components/Card.jsx'

const NAV = [
  { id: 'home', label: 'Home', icon: '🏠' },
  { id: 'collection', label: 'Collection', icon: '🃏' },
  { id: 'stats', label: 'Stats', icon: '📊' },
  { id: 'settings', label: 'Settings', icon: '⚙️' },
]

const SAMPLE = Array.from({ length: 8 }, (_, i) => ({
  id: i + 1,
  title: `Card #${i + 1}`,
  subtitle: 'Sample set',
  value: (Math.random() * 100).toFixed(2),
}))

export default function App() {
  const [active, setActive] = useState('home')

  return (
    <div className="flex min-h-dvh flex-col">
      <Header nav={NAV} active={active} onNavigate={setActive} />

      {/* pb-20 leaves room for the mobile bottom nav */}
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 pb-24 pt-4 sm:px-6 md:pb-8 lg:px-8">
        <section className="mb-6">
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
            {NAV.find((n) => n.id === active)?.label}
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400 sm:text-base">
            Mobile-first template — React + Vite + Tailwind CSS
          </p>
        </section>

        {/* 2 cols on phone → 3 on tablet → 4 on desktop */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
          {SAMPLE.map((c) => (
            <Card key={c.id} {...c} />
          ))}
        </div>
      </main>

      <BottomNav nav={NAV} active={active} onNavigate={setActive} />
    </div>
  )
}
