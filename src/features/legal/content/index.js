// The legal texts by language (owner decision F, 2026-12-03): Albanian is the
// governing text, every other language a translation of it with the same
// date. One place the app and the website pick a language from.
import * as sq from './sq.js'
import * as en from './en.js'
import * as de from './de.js'
import * as it from './it.js'
import * as es from './es.js'
import * as pl from './pl.js'
import * as ru from './ru.js'
import * as fr from './fr.js'

export const LEGAL = { sq, en, de, it, es, pl, ru, fr }

/** The texts for a language code ("de", "de-AT"), Albanian when there is none. */
export function legalFor(lang) {
  return LEGAL[String(lang || 'sq').slice(0, 2)] ?? sq
}
