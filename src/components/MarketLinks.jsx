import { marketLinks } from '../api/marketLinks.js'

// "Check prices on…" buttons; open the marketplace in a new tab.
export default function MarketLinks({ card }) {
  const groups = marketLinks(card)
  if (groups.length === 0) return null
  return (
    <section className="mt-3 rounded-xl bg-white/5 p-3" data-testid="market-links">
      <h3 className="text-xs font-semibold uppercase tracking-wider text-neutral-500">ดูราคาตลาด (เปิดเว็บในแท็บใหม่)</h3>
      {groups.map((g) => (
        <div key={g.group} className="mt-2">
          <p className="mb-1.5 text-xs text-neutral-400">{g.group}</p>
          <div className="flex flex-wrap gap-2">
            {g.links.map((l) => (
              <a key={l.label} href={l.href} target="_blank" rel="noopener noreferrer"
                className="inline-flex h-9 items-center gap-1 rounded-full border border-white/15 px-3 text-sm font-medium text-neutral-200 transition-colors hover:border-amber-400/60 hover:bg-amber-400/5">
                {l.label}
                <svg viewBox="0 0 20 20" fill="currentColor" className="size-3.5 text-neutral-500" aria-hidden="true">
                  <path d="M11 3a1 1 0 1 0 0 2h2.59l-6.3 6.29a1 1 0 1 0 1.42 1.42L15 6.41V9a1 1 0 1 0 2 0V4a1 1 0 0 0-1-1h-5Z" />
                  <path d="M5 5a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2v-3a1 1 0 1 0-2 0v3H5V7h3a1 1 0 0 0 0-2H5Z" />
                </svg>
              </a>
            ))}
          </div>
        </div>
      ))}
      <p className="mt-2 text-[11px] text-neutral-600">ผลลัพธ์บนเว็บปลายทางอาจรวมการ์ดใบอื่นที่ชื่อคล้ายกัน ควรตรวจรายละเอียดก่อนอ้างอิงราคา</p>
    </section>
  )
}
