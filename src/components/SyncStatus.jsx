import { timeAgo } from './format.js'

const DOT = {
  off: 'bg-neutral-600',
  idle: 'bg-emerald-400',
  syncing: 'bg-amber-400 animate-pulse',
  error: 'bg-rose-500',
  offline: 'bg-neutral-400',
}

export function SyncDot({ status, className = '' }) {
  return <span className={`inline-block size-2 shrink-0 rounded-full ${DOT[status]} ${className}`} aria-hidden="true" />
}

export function syncLabel(sync) {
  switch (sync.status) {
    case 'off': return 'This device only'
    case 'syncing': return 'Syncing…'
    case 'error': return 'Sync error'
    case 'offline': return 'Offline'
    default: return `Synced ${timeAgo(sync.lastSyncedAt)}`
  }
}
