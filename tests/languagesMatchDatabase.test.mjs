import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { LANGUAGES } from '../i18n/languages.js'

// AUDIT.md Pass 43, P1-02: the apps once offered Greek and Turkish while the
// database accepted 8 languages, so choosing one failed the
// profiles_preferred_language check (23514) and the error was ignored. The owner
// removed el/tr (2026-11-30). Every language the apps offer must be one the
// database and the translate-property function accept.

const migrations = fs.readdirSync(new URL('../supabase/migrations/', import.meta.url))
const sql = migrations.map((f) => fs.readFileSync(new URL(`../supabase/migrations/${f}`, import.meta.url), 'utf8')).join('\n')

function allowedBy(constraintPattern) {
  const m = constraintPattern.exec(sql)
  assert.ok(m, `constraint not found: ${constraintPattern}`)
  return [...m[1].matchAll(/'([a-z]{2})'/g)].map((x) => x[1])
}

test('every app language is allowed by profiles.preferred_language', () => {
  const allowed = allowedBy(/preferred_language[^;]*?CHECK \(preferred_language IN \(([^)]*)\)\)/i)
  for (const lang of LANGUAGES) assert.ok(allowed.includes(lang), `${lang} is offered but the database rejects it`)
})

test('every app language is allowed by properties.source_language', () => {
  const allowed = allowedBy(/properties_source_language_check\s+check \(source_language in \(([^)]*)\)\)/i)
  for (const lang of LANGUAGES) assert.ok(allowed.includes(lang), `${lang} is offered but listings cannot use it`)
})

test('every app language can be a translate-property target', () => {
  const fn = fs.readFileSync(new URL('../supabase/functions/translate-property/index.ts', import.meta.url), 'utf8')
  const m = /const LANGS = \[([^\]]*)\]/.exec(fn)
  assert.ok(m)
  const allowed = [...m[1].matchAll(/'([a-z]{2})'/g)].map((x) => x[1])
  for (const lang of LANGUAGES) assert.ok(allowed.includes(lang), `${lang} is offered but cannot be translated to`)
})
