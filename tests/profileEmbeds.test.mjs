import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'

// properties has two foreign keys to profiles (agent_id, and owner_id since
// migration 20261203091000). A select that embeds `profiles(...)` without
// naming the key is ambiguous, and the database answers it with HTTP 300
// (PGRST201): on 2026-12-04 every listing page, on the website and in the
// phone app, showed "Homes couldn't be loaded". The e2e fake backends do not
// read the select string, so only this test catches it.

const ROOTS = ['website/src', 'src', 'app', 'components', 'hooks', 'lib', 'data', 'contexts', 'supabase/functions']
const SKIP = new Set(['node_modules', 'dist', 'locales', 'content'])

function* files(dir) {
  let names
  try { names = readdirSync(dir) } catch { return }
  for (const name of names) {
    if (SKIP.has(name)) continue
    const path = join(dir, name)
    if (statSync(path).isDirectory()) yield* files(path)
    else if (/\.(m?js|jsx|ts|tsx)$/.test(name)) yield path
  }
}

test('every embedded profiles(...) in a select names its foreign key', () => {
  const bad = []
  for (const root of ROOTS) {
    for (const file of files(root)) {
      const text = readFileSync(file, 'utf8')
      // Only query strings: `profiles(` right after a select's `,` / `:` / `(` / quote.
      for (const m of text.matchAll(/['"`(,:]\s*profiles\s*\(/g)) {
        const line = text.slice(0, m.index).split('\n').length
        bad.push(`${file}:${line}`)
      }
    }
  }
  assert.deepEqual(bad, [], 'use profiles!<constraint>(...) e.g. profiles!properties_agent_id_fkey(...)')
})
