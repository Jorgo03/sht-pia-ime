// Mortgage estimate for the calculator on sale listings and its own page,
// shared by the website and the phone app. Pure, so `npm test` checks it.
// An estimate only: the rate is whatever the person types (the screens say
// to ask a bank for the real one), and fees and insurance are not included.

/** Starting values for the form: 20% down, 20 years, an example rate. */
export const MORTGAGE_DEFAULTS = Object.freeze({ downPercent: 20, years: 20, ratePercent: 5 })
export const MORTGAGE_LIMITS = Object.freeze({ maxYears: 40, maxRatePercent: 30 })

/**
 * Monthly payment of a fixed-rate loan repaid in equal monthly instalments.
 * Returns null when the inputs cannot describe a loan (no price, negative
 * numbers, 100% down, zero years), so a screen shows a dash, not NaN.
 */
export function mortgageEstimate({ price, downPercent, ratePercent, years }) {
  // An empty field is "not filled in", not 0 (Number('') is 0).
  const num = (v) => (v === '' || v == null ? NaN : Number(v))
  const p = num(price)
  const down = num(downPercent)
  const rate = num(ratePercent)
  const y = num(years)
  if (![p, down, rate, y].every(Number.isFinite)) return null
  if (p <= 0 || down < 0 || down >= 100 || rate < 0 || rate > MORTGAGE_LIMITS.maxRatePercent) return null
  if (y <= 0 || y > MORTGAGE_LIMITS.maxYears) return null
  const loan = p * (1 - down / 100)
  const n = Math.round(y * 12)
  const r = rate / 100 / 12
  const monthly = r === 0 ? loan / n : (loan * r) / (1 - (1 + r) ** -n)
  const total = monthly * n
  return { loan, downPayment: p - loan, monthly, total, interest: total - loan, months: n }
}
