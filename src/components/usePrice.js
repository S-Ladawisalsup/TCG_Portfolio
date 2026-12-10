import { useCallback } from 'react'
import { useRates, toTHB } from '../api/fx.js'
import { money, thb } from './format.js'

// Formatters that show prices in THB (falls back to the source currency if no rate yet).
export function usePrice() {
  const rates = useRates()

  const price = useCallback((amount, currency = 'USD') => {
    if (amount == null) return '-'
    const v = toTHB(amount, currency, rates)
    return v == null ? money(amount, currency) : thb(v)
  }, [rates])

  // sums = { USD: 10, JPY: 500 } from totalValue()
  const total = useCallback((sums) => {
    const entries = Object.entries(sums ?? {})
    if (entries.length === 0) return '-'
    let sum = 0
    for (const [cur, amt] of entries) {
      const v = toTHB(amt, cur, rates)
      if (v == null) return entries.length === 1 ? money(amt, cur) : '-'
      sum += v
    }
    return thb(sum)
  }, [rates])

  return { price, total, rates }
}
