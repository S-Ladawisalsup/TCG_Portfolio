import { useEffect } from 'react'
import Icon from './Icon.jsx'

// Bottom sheet on mobile, centered dialog on desktop.
export default function Sheet({ open, onClose, title, children }) {
  useEffect(() => {
    if (!open) return
    const onKey = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = prev
    }
  }, [open, onClose])

  if (!open) return null
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center md:items-center md:p-6" role="dialog" aria-modal="true" aria-label={title}>
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={onClose} />
      <div className="pb-safe relative max-h-[85dvh] w-full overflow-y-auto rounded-t-3xl border-t border-white/10 bg-neutral-900 md:max-w-md md:rounded-2xl md:border">
        <div className="mx-auto mt-2.5 h-1 w-10 rounded-full bg-white/20 md:hidden" />
        <div className="flex items-center justify-between px-5 pb-2 pt-3">
          <h2 className="text-base font-semibold">{title}</h2>
          <button onClick={onClose} aria-label="Close"
            className="-mr-2 grid size-9 place-items-center rounded-full text-neutral-400 hover:bg-white/5">
            <Icon name="x" className="size-5" />
          </button>
        </div>
        <div className="px-5 pb-5">{children}</div>
      </div>
    </div>
  )
}
