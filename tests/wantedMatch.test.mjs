import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { notificationCopy, notificationRoute } from '../src/features/notifications/lib/feed.js'
import { buildPush, safeRoute } from '../supabase/functions/push-dispatch/logic.js'

// AUDIT-025: nothing told a buyer when a listing matching their "wanted home"
// was published. The database now queues a `wanted_match` notification
// (migration *_wanted_home_match_alerts.sql); the feed, the push and both
// apps must understand that kind.

const PID = '0b5c3f0e-1111-4222-8333-444455556666'

test('a wanted_match opens the listing', () => {
  assert.equal(notificationRoute({ kind: 'wanted_match', data: { property_id: PID } }), `/property/${PID}`)
  assert.equal(notificationRoute({ kind: 'wanted_match', data: { property_id: 'nope' } }), '/saved-searches')
})

test('the feed has its own title and body', () => {
  const t = (k) => k
  assert.deepEqual(notificationCopy({ kind: 'wanted_match', data: { property_id: PID } }, t), {
    title: 'notifications.kinds.wanted_match.title',
    body: 'notifications.kinds.wanted_match.body',
  })
})

test('the push names no address or price, in every language', () => {
  for (const lang of ['sq', 'en', 'de', 'it', 'es', 'fr', 'pl', 'ru']) {
    const p = buildPush({ kind: 'wanted_match', data: { property_id: PID }, lang })
    assert.equal(p.title, 'Shtëpia.ime')
    assert.ok(p.body.length > 10, lang)
    assert.equal(p.url, `/property/${PID}`)
  }
  assert.match(buildPush({ kind: 'wanted_match', data: { property_id: PID }, lang: 'sq' }).body, /kërk/)
})

test('the copy exists in all 8 locales', () => {
  for (const l of ['sq', 'en', 'de', 'it', 'es', 'pl', 'ru', 'fr']) {
    const j = JSON.parse(fs.readFileSync(`src/i18n/locales/${l}.json`, 'utf8'))
    assert.equal(typeof j.notifications.kinds.wanted_match?.title, 'string', l)
    assert.equal(typeof j.notifications.kinds.wanted_match?.body, 'string', l)
  }
})

test('the migration adds the kind and a trigger that never blocks publishing', () => {
  const file = fs.readdirSync('supabase/migrations').find((f) => f.endsWith('_wanted_home_match_alerts.sql'))
  assert.ok(file, 'migration file')
  const sql = fs.readFileSync(`supabase/migrations/${file}`, 'utf8')
  assert.match(sql, /'wanted_match'/)
  assert.match(sql, /create trigger properties_notify_wanted_matches/)
  assert.match(sql, /exception when others then\s+return new;/)
  assert.match(sql, /security definer/)
})

// Both sides (20261129144210_wanted_lead_both_sides): the agent whose listing
// fits a request is told too, and can send it as a message.
test('a wanted_lead opens the requests that fit your listings', () => {
  assert.equal(notificationRoute({ kind: 'wanted_lead', data: { side: 'request' } }), '/matches')
  assert.equal(safeRoute('/matches'), '/matches')
})

test('a wanted_lead says the city for a new request, how many for a new listing', () => {
  const t = (k, o) => `${k}${o ? JSON.stringify(o) : ''}`
  assert.match(notificationCopy({ kind: 'wanted_lead', data: { side: 'request', city: 'Durrës', count: 1 } }, t).body, /bodyRequest\{"city":"Durrës"\}/)
  assert.match(notificationCopy({ kind: 'wanted_lead', data: { side: 'request', city: 'Durrës', count: 3 } }, t).body, /bodyRequestMany.*"total":3/)
  assert.match(notificationCopy({ kind: 'wanted_lead', data: { side: 'listing', count: 2 } }, t).body, /bodyListingMany.*"total":2/)
  assert.match(notificationCopy({ kind: 'wanted_match', data: { count: 4 } }, t).body, /wanted_match\.bodyMany/)
  const push = buildPush({ kind: 'wanted_lead', data: { side: 'request', city: 'Vlorë' }, lang: 'sq' })
  assert.equal(push.url, '/matches')
  assert.match(push.body, /Vlorë/)
  assert.match(buildPush({ kind: 'wanted_lead', data: { side: 'listing', count: 5 }, lang: 'en' }).body, /5 requests/)
})

test('every language has the wanted_lead words and the matches page', () => {
  for (const l of fs.readdirSync('src/i18n/locales').filter((f) => f.endsWith('.json'))) {
    const j = JSON.parse(fs.readFileSync(`src/i18n/locales/${l}`, 'utf8'))
    for (const k of ['title', 'bodyRequest', 'bodyRequestMany', 'bodyRequestNoCity', 'bodyListing', 'bodyListingMany']) {
      assert.equal(typeof j.notifications.kinds.wanted_lead?.[k], 'string', `${l} ${k}`)
    }
    for (const k of ['titlePre', 'titleEm', 'lead', 'empty', 'send', 'sent', 'failed', 'offer']) assert.equal(typeof j.matches?.[k], 'string', `${l} matches.${k}`)
    assert.match(j.matches.offer, /\{\{url\}\}/, l)
  }
})

test('the both-sides migration: one fit rule, a request trigger, and an offer only for a fitting listing of your own', () => {
  const sql = fs.readFileSync('supabase/migrations/20261129144210_wanted_lead_both_sides.sql', 'utf8')
  assert.match(sql, /'wanted_lead'/)
  assert.match(sql, /create or replace function public\.wanted_fits/)
  assert.match(sql, /create trigger wanted_homes_notify_leads/)
  assert.match(sql, /not your listing/)
  assert.match(sql, /listing does not fit this request/)
  assert.match(sql, /users_have_block/)
  assert.match(sql, /revoke all on function public\.offer_wanted_match\(uuid, uuid, text\) from public, anon;/)
})
