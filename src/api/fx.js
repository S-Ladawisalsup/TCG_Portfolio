// Exchange rates → everything is displayed in THB.
// Prices stay stored in their source currency (e.g. USD from TCGplayer) and are converted
// at display time. Rates: open.er-api.com (ExchangeRate-API, daily), fallback
// frankfurter.dev (ECB). Cached in localStorage for 12 h; stale rates are still used.
import { useEffect, useSyncExternalStore } from 'react'

const KEY = 'tcg-portfolio:fx'
const TTL = 12 * 3600_000

const read = () => {
  try {
    return JSON.parse(localStorage.getItem(KEY))
  } catch {
    return null
  }
}

let state = read() // { at, date, source, thbPer: { USD: 33.9, JPY: 0.21, THB: 1 } }
const listeners = new Set()
let inflight = null

function set(next) {
  state = next
  try {
    localStorage.setItem(KEY, JSON.stringify(next))
  } catch {
    /* ignore */
  }
  listeners.forEach((fn) => fn())
}

// base-USD rates → "THB per 1 unit of X"
function toThbPer(rates) {
  const thb = rates.THB
  if (!thb) throw new Error('THB missing')
  const out = { THB: 1 }
  for (const [code, r] of Object.entries(rates)) if (r) out[code] = thb / r
  return out
}

async function fetchRates() {
  try {
    const res = await fetch('https://open.er-api.com/v6/latest/USD')
    const d = await res.json()
    if (d.result !== 'success') throw new Error('er-api failed')
    return { at: Date.now(), date: d.time_last_update_utc?.slice(5, 16), source: 'exchangerate-api.com', thbPer: toThbPer(d.rates) }
  } catch {
    const res = await fetch('https://api.frankfurter.dev/v1/latest?from=USD&to=THB,JPY')
    const d = await res.json()
    return { at: Date.now(), date: d.date, source: 'frankfurter.dev (ECB)', thbPer: toThbPer({ USD: 1, ...d.rates }) }
  }
}

export function ensureRates() {
  if ((state && Date.now() - state.at < TTL) || inflight) return
  inflight = fetchRates().then(set).catch(() => {}).finally(() => { inflight = null })
}

const subscribe = (fn) => {
  listeners.add(fn)
  return () => listeners.delete(fn)
}

export function useRates() {
  const rates = useSyncExternalStore(subscribe, () => state)
  useEffect(() => ensureRates(), [])
  return rates
}

export function toTHB(amount, currency, rates) {
  if (amount == null) return null
  if (currency === 'THB') return amount
  const r = rates?.thbPer?.[currency]
  return r ? amount * r : null
}
