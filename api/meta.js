// Page heads for listing and profile pages, written on request (Vercel function).
//
// vercel.json rewrites /property/:id, /agent/:id and /user/:id here. The
// website is client-rendered, and link previews (WhatsApp, Facebook) and
// search engines read the <head> before any JavaScript runs. Building one
// file per listing at deploy time (the earlier approach) went stale: a listing
// posted after the deploy was shared as the generic site. This answers with
// the built page plus that listing's or person's own title, text, photo,
// canonical address, hreflang links for the 8 languages and schema.org data,
// always current. The page's JavaScript then runs exactly as before.
//
// Data: only what any visitor may see, read with the public anon key, so the
// database's own rules (RLS, public_profile()) decide what is shown. Any
// failure serves the plain page: the site must never break for a missing head.

import { createRequire } from 'node:module'

import { DEFAULT_LANGUAGE, isLanguage } from '../i18n/languages.js'
import {
  applyHead, isUuid, listingHead, listingJsonLd, profileHead, profileJsonLd, siteUrl,
} from '../scripts/website/seo.mjs'

// require() with literal paths, so Vercel's file tracing ships the JSON
// (import attributes depend on the runtime's Node version).
const require = createRequire(import.meta.url)
const LOCALES = {
  sq: require('../src/i18n/locales/sq.json'),
  en: require('../src/i18n/locales/en.json'),
  de: require('../src/i18n/locales/de.json'),
  it: require('../src/i18n/locales/it.json'),
  es: require('../src/i18n/locales/es.json'),
  pl: require('../src/i18n/locales/pl.json'),
  ru: require('../src/i18n/locales/ru.json'),
  fr: require('../src/i18n/locales/fr.json'),
}
const sq = LOCALES.sq
const KINDS = new Set(['property', 'agent', 'user'])
const LISTING_FIELDS = 'id,title,title_i18n,description,description_i18n,city,price,currency,image_urls,created_at'

// The built page, fetched once per warm instance from this deployment.
let shellCache = null

/** The deployment's own origin: only Vercel's own names or localhost, never a caller-chosen host. */
export function ownOrigin(req, env = process.env) {
  const host = String(req.headers?.['x-forwarded-host'] || req.headers?.host || '').toLowerCase()
  if (/^(localhost|127\.0\.0\.1)(:\d+)?$/.test(host)) return `http://${host}`
  const known = [env.VERCEL_URL, env.VERCEL_BRANCH_URL, env.VERCEL_PROJECT_PRODUCTION_URL, siteUrl(env)?.replace(/^https:\/\//, '')]
    .filter(Boolean).map((h) => String(h).toLowerCase())
  if (known.includes(host)) return `https://${host}`
  return env.VERCEL_URL ? `https://${env.VERCEL_URL}` : null
}

async function loadShell(req) {
  if (shellCache) return shellCache
  const origin = ownOrigin(req)
  if (!origin) return null
  // The visitor's cookie only goes back to this same deployment: it is what
  // lets the fetch through Vercel's preview protection.
  const headers = req.headers?.cookie ? { cookie: req.headers.cookie } : {}
  const res = await fetch(`${origin}/`, { headers, signal: AbortSignal.timeout(4000) })
  if (!res.ok) return null
  const html = await res.text()
  if (!html.includes('</head>')) return null
  shellCache = html
  return html
}

async function readRow(kind, id) {
  const base = (process.env.EXPO_PUBLIC_SUPABASE_URL || process.env.VITE_SUPABASE_URL || '').trim().replace(/\/+$/, '')
  const key = (process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY || '').trim()
  if (!base.startsWith('https://') || !key) throw new Error('Supabase not configured')
  const headers = { apikey: key, Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' }
  const res = kind === 'property'
    ? await fetch(`${base}/rest/v1/properties?select=${LISTING_FIELDS}&id=eq.${id}&status=eq.active&limit=1`, { headers, signal: AbortSignal.timeout(4000) })
    : await fetch(`${base}/rest/v1/rpc/public_profile`, { method: 'POST', headers, body: JSON.stringify({ p_user: id }), signal: AbortSignal.timeout(4000) })
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  const rows = await res.json()
  return Array.isArray(rows) ? rows[0] ?? null : null
}

/** The head for one request, or null when the row does not exist (or is not public). Exported for the tests. */
export function headFor(kind, id, row, { site, lang }) {
  const locale = LOCALES[lang] ?? LOCALES[DEFAULT_LANGUAGE]
  const fallbackDescription = locale.seo?.siteDescription ?? sq.seo.siteDescription
  if (!row) return null
  if (kind === 'property') {
    const head = listingHead(row, { site, fallbackDescription, lang })
    return { ...head, lang, hreflang: true, jsonLd: listingJsonLd(row, head, lang) }
  }
  const strings = { agent: locale.publicProfile?.agent ?? sq.publicProfile.agent, published: locale.publicProfile?.published ?? sq.publicProfile.published }
  const head = profileHead(row, { site, path: `/${kind}/${id}`, strings, fallbackDescription })
  return { ...head, lang, hreflang: true, jsonLd: profileJsonLd(row, head, lang) }
}

export default async function handler(req, res) {
  const url = new URL(req.url || '/', 'https://meta.invalid')
  const kind = url.searchParams.get('kind')
  const id = url.searchParams.get('id') || ''
  const asked = url.searchParams.get('lang')
  const lang = isLanguage(asked) ? asked : DEFAULT_LANGUAGE

  let shell = null
  try {
    shell = await loadShell(req)
  } catch {
    shell = null
  }
  if (!shell) {
    // Without the page there is nothing to serve; a plain error is better
    // than a broken page, and short so the next request tries again.
    res.statusCode = 502
    res.setHeader('Cache-Control', 'no-store')
    return res.end('Page unavailable')
  }

  let html = shell
  let status = 200
  let cache = 'public, max-age=0, s-maxage=300, stale-while-revalidate=3600'
  const site = siteUrl(process.env) || ownOrigin(req)
  if (!KINDS.has(kind) || !isUuid(id)) {
    status = 404
    html = applyHead(shell, { title: sq.seo.siteTitle, description: sq.seo.siteDescription, noindex: true })
  } else {
    try {
      const head = headFor(kind, id, await readRow(kind, id), { site, lang })
      if (head) {
        html = applyHead(shell, head)
      } else {
        // Gone, never existed, or not public: the page shows its own
        // "not found"; search engines should drop it.
        status = 404
        html = applyHead(shell, { title: sq.seo.siteTitle, description: sq.seo.siteDescription, noindex: true })
      }
    } catch {
      // Database unreachable: the plain page, not cached for long.
      cache = 'no-store'
    }
  }
  res.statusCode = status
  res.setHeader('Content-Type', 'text/html; charset=utf-8')
  res.setHeader('Cache-Control', cache)
  res.end(html)
}
