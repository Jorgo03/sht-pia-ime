import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'

// AUDIT-012: a migration file's version must be the version the live database
// recorded, or `supabase migration list` / `db push` report drift.
// server_form_checks was applied live as 20261104215248 (list_migrations,
// 2026-11-13) but the file said 20261104210000.

const files = fs.readdirSync(new URL('../supabase/migrations/', import.meta.url)).filter((f) => f.endsWith('.sql'))

test('server_form_checks carries its live version', () => {
  assert.deepEqual(files.filter((f) => f.endsWith('_server_form_checks.sql')), ['20261104215248_server_form_checks.sql'])
})

// AUDIT.md Pass 42, P0-D2: ai_take_quota was applied live as 20261117202820
// (list_migrations, 2026-11-30) but the file said 20261117200000.
test('ai_take_quota carries its live version', () => {
  assert.deepEqual(files.filter((f) => f.endsWith('_ai_take_quota.sql')), ['20261117202820_ai_take_quota.sql'])
})

test('no migration name is used twice', () => {
  const names = files.map((f) => f.replace(/^\d{14}_/, ''))
  assert.equal(new Set(names).size, names.length)
})

test('no migration hard-codes a project address (P0-D10)', () => {
  // Use public.project_url() (20261201000000). The fallback inside that one
  // function is the only place production's address may appear; older files
  // that predate it are listed so a new one cannot add another.
  const allowed = new Set([
    '20261021003934_profile_avatar_update.sql',
    '20261108210219_notification_center.sql',
    '20261109080835_saved_search_push_alerts.sql',
    '20261116174445_price_history_and_exchange_rates.sql',
    '20261201000000_project_url_from_vault.sql',
  ])
  for (const f of files) {
    const sql = fs.readFileSync(new URL(`../supabase/migrations/${f}`, import.meta.url), 'utf8')
    // Backslashes dropped so a regex-escaped address (\.supabase\.co) is caught too.
    const code = sql.replace(/^\s*--[^\n]*/gm, '').replaceAll('\\', '')
    if (/[a-z0-9]{20}\.supabase\.co/.test(code)) assert.ok(allowed.has(f), `${f} hard-codes a project address`)
  }
})

test('every migration file has a unique 14-digit version', () => {
  const versions = files.map((f) => f.split('_')[0])
  for (const v of versions) assert.match(v, /^\d{14}$/)
  assert.equal(new Set(versions).size, versions.length)
})
