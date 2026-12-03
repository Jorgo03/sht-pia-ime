// Checks a listing's title against the rest of its form, for the new-listing
// and edit forms on the website and in the app (bug-fix pass 2026-12-03,
// "data cleanup"). They warn, they never block: the person publishing
// decides. Run on what is being typed only, never on stored listings (owner
// decision G keeps the existing test listings as they are). Pure, tested by
// tests/listingChecks.test.mjs.

import { CITIES } from '../data/locations.js'

const fold = (s) =>
  String(s ?? '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()

const words = (s) => fold(s).split(/[^\p{L}\p{N}]+/u).filter(Boolean)

// Words that say "for rent" / "for sale" in the 8 languages.
const RENT = ['qira', 'qera', 'qiraja', 'rent', 'rental', 'affitto', 'affittasi', 'miete', 'mieten', 'alquiler', 'louer', 'wynajem', 'wynajmu', 'аренда', 'аренду', 'сдается', 'сдаётся']
const SALE = ['shitje', 'shitet', 'shes', 'sale', 'vendita', 'vendesi', 'kaufen', 'verkauf', 'venta', 'vente', 'vendre', 'sprzedaz', 'sprzedam', 'продажа', 'продается', 'продаётся']

// City names and their short forms, folded, longest first so "Shën Gjin"
// is tried before a shorter name inside it.
// Town names that are also everyday words in a title ("has" in English, "lac"
// in French, "mat") are left out: a false warning teaches people to ignore it.
const AMBIGUOUS = new Set(['mat', 'has', 'lac'])
const CITY_KEYS = CITIES.flatMap((c) => [c.city, ...Object.values(c.names ?? {})].filter(Boolean).map((n) => [fold(n), c.city]))
  .filter(([key]) => !AMBIGUOUS.has(key))
  .sort((a, b) => b[0].length - a[0].length)

/** The city a title names, by its canonical name, or null when it names none. */
export function cityInTitle(title) {
  const t = ` ${words(title).join(' ')} `
  for (const [key, city] of CITY_KEYS) {
    if (key.length >= 3 && t.includes(` ${key} `)) return city
  }
  return null
}

/**
 * Warnings for a form: [{ kind: 'deal', says: 'rent' | 'sale' }] when the
 * title says the other deal, [{ kind: 'city', says: <city> }] when it names a
 * different city than the one picked.
 */
export function titleWarnings({ title, listingType, city }) {
  const out = []
  const w = new Set(words(title))
  const saysRent = RENT.some((x) => w.has(fold(x)))
  const saysSale = SALE.some((x) => w.has(fold(x)))
  if (listingType === 'sale' && saysRent && !saysSale) out.push({ kind: 'deal', says: 'rent' })
  if ((listingType === 'rent' || listingType === 'daily_rent') && saysSale && !saysRent) out.push({ kind: 'deal', says: 'sale' })
  const named = cityInTitle(title)
  if (named && city && named !== city) out.push({ kind: 'city', says: named })
  return out
}
