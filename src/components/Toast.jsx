import { useStore } from '../store.jsx'
import Icon from './Icon.jsx'

export default function Toast() {
  const { toast } = useStore()
  if (!toast) return null
  return (
    <div key={toast.id} role="status"
      className="pointer-events-none fixed inset-x-0 bottom-24 z-[60] flex justify-center px-4 md:bottom-8">
      <div className="toast-in flex items-center gap-2 rounded-full border border-white/10 bg-neutral-800 px-4 py-2.5 text-sm shadow-xl">
        <Icon name="check" className="size-4 text-amber-400" strokeWidth={2.5} />
        {toast.message}
      </div>
    </div>
  )
}
