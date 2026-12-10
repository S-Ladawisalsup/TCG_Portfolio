const SYMBOL = { USD: '$', THB: '฿', JPY: '¥' }

// null/undefined price → "-" (unknown)
export function money(n, currency = 'USD') {
  if (n == null || Number.isNaN(n)) return '-'
  const digits = currency === 'JPY' ? 0 : 2
  return `${SYMBOL[currency] ?? ''}${n.toLocaleString('en-US', { minimumFractionDigits: digits, maximumFractionDigits: digits })}`
}

// THB with 2 decimals below ฿1,000 and whole baht above
export function thb(n) {
  if (n == null || Number.isNaN(n)) return '-'
  const digits = Math.abs(n) >= 1000 ? 0 : 2
  return `฿${n.toLocaleString('en-US', { minimumFractionDigits: digits, maximumFractionDigits: digits })}`
}

// English name, else the local name (card not released in English yet), else the code
export const displayName = (card) => card?.name ?? card?.localName ?? card?.code ?? 'Unknown card'

export const timeOf = (t) =>
  new Date(t).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })

export function timeAgo(t) {
  if (!t) return 'never'
  const s = Math.round((Date.now() - new Date(t).getTime()) / 1000)
  if (s < 45) return 'just now'
  if (s < 3600) return `${Math.round(s / 60)} min ago`
  if (s < 86400) return `${Math.round(s / 3600)} h ago`
  return new Date(t).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })
}

export const plural = (n, word) => `${n} ${n === 1 ? word : `${word}s`}`

export function dayLabel(t) {
  const d = new Date(t)
  const today = new Date()
  const start = (x) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime()
  const diff = Math.round((start(today) - start(d)) / 86_400_000)
  if (diff === 0) return 'Today'
  if (diff === 1) return 'Yesterday'
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
}
