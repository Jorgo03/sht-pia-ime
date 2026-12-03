// Price display currency (DECISIONS.md W4). Rates are units per 1 EUR, as
// stored in public.exchange_rates. Pure, shared by the app and the tests.

/** Currencies a visitor can show prices in, after "as listed" (null). */
export const DISPLAY_CURRENCIES = ['ALL', 'EUR', 'USD', 'GBP'];

export const isDisplayCurrency = (c) => typeof c === 'string' && DISPLAY_CURRENCIES.includes(c);

/**
 * `amount` in `from` converted to `to`, or null when it cannot be (unknown
 * currency or no rate yet). Same currency returns the amount unchanged.
 */
export function convertAmount(amount, from, to, rates) {
  const value = Number(amount);
  if (!Number.isFinite(value)) return null;
  const src = (from || 'EUR').toUpperCase();
  const dst = (to || src).toUpperCase();
  if (src === dst) return value;
  const fromRate = src === 'EUR' ? 1 : Number(rates?.[src]);
  const toRate = dst === 'EUR' ? 1 : Number(rates?.[dst]);
  if (!(fromRate > 0) || !(toRate > 0)) return null;
  return (value / fromRate) * toRate;
}

/**
 * Rounds a converted price so it does not look more exact than a daily rate
 * is: whole units under 1,000, then to 3 significant figures.
 */
export function roundConverted(value) {
  if (!Number.isFinite(value)) return value;
  const abs = Math.abs(value);
  if (abs < 1000) return Math.round(value);
  const step = 10 ** (Math.floor(Math.log10(abs)) - 2);
  return Math.round(value / step) * step;
}

/** { ALL: 98.7, ... } from exchange_rates rows. */
export const ratesMap = (rows) =>
  Object.fromEntries((rows ?? []).filter((r) => r && Number(r.per_eur) > 0).map((r) => [String(r.currency), Number(r.per_eur)]));

/**
 * When the rates were last updated and by whom, from exchange_rates rows
 * (`updated_at`, `source`): the newest row. Null when there are none. The
 * currency converter shows it so nobody mistakes a daily rate for a live one.
 */
export function ratesAsOf(rows) {
  const dated = (rows ?? []).filter((r) => r && r.updated_at && !Number.isNaN(Date.parse(r.updated_at)));
  if (!dated.length) return null;
  const newest = dated.reduce((a, b) => (Date.parse(b.updated_at) > Date.parse(a.updated_at) ? b : a));
  return { at: newest.updated_at, source: newest.source ? String(newest.source) : null };
}

/**
 * The currency a price is also shown in, next to the listed one: lek for a
 * price in euro, dollars or pounds, euro for a price in lek. The way
 * Albanian buyers compare prices, since both currencies are in daily use.
 */
export const secondCurrency = (listed) => ((listed || 'EUR').toUpperCase() === 'ALL' ? 'EUR' : 'ALL');

/**
 * Search filters in the visitor's display currency (owner decision D,
 * 2026-12-03). Filters are kept and queried in euros (the URL, saved
 * searches, the database's own conversion of lek prices); these two turn a
 * euro amount into what the field shows, and what was typed back into euros.
 * `filterCurrency` is the currency the fields use: the chosen one once its
 * rate is known, euros otherwise (and for "as listed").
 */
export function filterCurrency(display, rates) {
  const c = (display || 'EUR').toUpperCase();
  return c === 'EUR' || Number(rates?.[c]) > 0 ? c : 'EUR';
}

export function fromEur(eur, display, rates) {
  const c = filterCurrency(display, rates);
  if (eur == null || eur === '' || !Number.isFinite(Number(eur))) return null;
  if (c === 'EUR') return Number(eur);
  return roundConverted(convertAmount(Number(eur), 'EUR', c, rates));
}

export function toEur(amount, display, rates) {
  const c = filterCurrency(display, rates);
  if (amount == null || amount === '' || !Number.isFinite(Number(amount))) return null;
  if (c === 'EUR') return Number(amount);
  return Math.round(convertAmount(Number(amount), c, 'EUR', rates));
}
