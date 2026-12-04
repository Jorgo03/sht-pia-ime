#!/usr/bin/env node
// Builds the website (website/, DECISIONS.md W10) into dist/ for Vercel.
//
// Vite builds the site (website/vite.config.mjs), then this adds what the
// live address does for the phone apps:
//   - /privacy, /terms, /cookies: the legal pages the apps link to, rendered
//     from src/features/legal/content/ (the same texts the apps show);
//   - public/ (icons, /.well-known/ app links);
//   - /api/auth-relay lives in the root api/ folder and is served by Vercel
//     on its own, whatever this build writes.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { PRIVATE_PAGES, PUBLIC_PAGES, applyHead, isUuid, robotsTxt, siteUrl, sitemapXml } from './website/seo.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = path.join(root, process.argv[2] || 'dist');

// The legal texts in all 8 languages (owner decision F, 2026-12-03); Albanian governs.
const { LEGAL } = await import('../src/features/legal/content/index.js');
const LANG_NAMES = { sq: 'Shqip', en: 'English', de: 'Deutsch', it: 'Italiano', es: 'Español', pl: 'Polski', ru: 'Русский', fr: 'Français' };
const UI = Object.fromEntries(Object.keys(LEGAL).map((l) => [l, JSON.parse(fs.readFileSync(path.join(root, 'src', 'i18n', 'locales', `${l}.json`), 'utf8'))]));
const TITLE_KEYS = { privacy: 'privacyPolicy', terms: 'termsOfService', cookies: 'cookiePolicy' };
const numericDate = (iso) => iso.split('-').reverse().join('.');

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const contactEmail = /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test((process.env.EXPO_PUBLIC_LEGAL_CONTACT_EMAIL || '').trim())
  ? process.env.EXPO_PUBLIC_LEGAL_CONTACT_EMAIL.trim()
  : null;

function renderDoc(doc, contact) {
  const parts = doc.intro.map((p) => `<p>${esc(p)}</p>`);
  for (const s of doc.sections) {
    parts.push(`<h2>${esc(s.h)}</h2>`);
    for (const p of s.p ?? []) parts.push(`<p>${esc(p)}</p>`);
    if (s.ul?.length) parts.push(`<ul>${s.ul.map((li) => `<li>${esc(li)}</li>`).join('')}</ul>`);
    for (const p of s.p2 ?? []) parts.push(`<p>${esc(p)}</p>`);
    if (s.contact) {
      parts.push(contactEmail
        ? `<p>${esc(contact.withEmail)}<a href="mailto:${esc(contactEmail)}">${esc(contactEmail)}</a></p>`
        : `<p>${esc(contact.withoutEmail)}</p>`);
    }
  }
  return parts.join('\n');
}

const PAGES = ['privacy', 'terms', 'cookies'].map((slug) => ({ slug }));

// One page per document with all 8 languages in it: Albanian shows first; a
// tiny script shows the visitor's language instead (?lang= or the language
// they picked on the site, kept in localStorage 'fho_lang'). Without
// JavaScript the Albanian, which governs, is what shows.
function page({ slug }) {
  const blocks = Object.entries(LEGAL).map(([lang, texts]) => {
    const ui = UI[lang].legal;
    const title = ui[TITLE_KEYS[slug]];
    return `<section class="doc" lang="${lang}" data-lang="${lang}" data-title="${esc(title)}"${lang === 'sq' ? '' : ' hidden'}>
<h1>${esc(title)}</h1>
<p class="updated">${esc(ui.lastUpdated.replace('{{date}}', numericDate(texts.UPDATED)))}</p>
${lang === 'sq' ? '' : `<p class="note">${esc(ui.languageNote)}</p>`}
${renderDoc(texts[slug], texts.contact)}
</section>`;
  }).join('\n');
  const nav = Object.keys(LEGAL).map((l) => `<a href="?lang=${l}" hreflang="${l}" lang="${l}" data-l="${l}">${LANG_NAMES[l]}</a>`).join(' · ');
  const sqTitle = UI.sq.legal[TITLE_KEYS[slug]];
  return `<!doctype html>
<html lang="sq">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>${esc(sqTitle)} | Shtëpia.ime</title>
<meta name="description" content="${esc(`${sqTitle} · ${UI.en.legal[TITLE_KEYS[slug]]} | Shtëpia.ime`)}" />
<link rel="icon" href="/favicon.svg" type="image/svg+xml" />
<style>
  body { margin: 0; font: 16px/1.6 system-ui, -apple-system, "Segoe UI", sans-serif; color: #1a1714; background: #fff; }
  main { max-width: 720px; margin: 0 auto; padding: 32px 20px 80px; }
  h1 { font-size: 32px; line-height: 1.2; margin: 24px 0 8px; }
  h2 { font-size: 20px; margin: 32px 0 8px; }
  .updated { color: #6b6158; font-size: 14px; }
  .note { padding: 10px 14px; border-left: 3px solid #e85d00; background: #fff6ef; font-size: 14px; }
  .langs { font-size: 14px; color: #6b6158; }
  .langs a[aria-current] { font-weight: 700; color: #1a1714; text-decoration: none; }
  a { color: #b84a00; }
</style>
</head>
<body>
<main>
<nav class="langs" aria-label="Language">${nav}</nav>
${blocks}
</main>
<script>
(function () {
  var langs = ${JSON.stringify(Object.keys(LEGAL))};
  var pick = null;
  try { pick = new URLSearchParams(location.search).get('lang') || localStorage.getItem('fho_lang'); } catch (e) {}
  if (langs.indexOf(pick) < 0) pick = 'sq';
  document.querySelectorAll('section.doc').forEach(function (el) {
    var on = el.getAttribute('data-lang') === pick;
    el.hidden = !on;
    if (on) document.title = el.getAttribute('data-title') + ' | Shtëpia.ime';
  });
  document.querySelectorAll('.langs a').forEach(function (a) {
    if (a.getAttribute('data-l') === pick) a.setAttribute('aria-current', 'true');
  });
  document.documentElement.lang = pick;
})();
</script>
</body>
</html>
`;
}

execFileSync(process.execPath, [path.join(root, 'node_modules', 'vite', 'bin', 'vite.js'), 'build', '--config', path.join(root, 'website', 'vite.config.mjs'), '--outDir', out], { stdio: 'inherit' });
// Icons and /.well-known; never over a file the site build wrote.
fs.cpSync(path.join(root, 'public'), out, { recursive: true, force: false });
for (const p of PAGES) {
  fs.mkdirSync(path.join(out, p.slug), { recursive: true });
  fs.writeFileSync(path.join(out, p.slug, 'index.html'), page(p));
}

// What search engines and link previews read before any JavaScript runs:
// each public page's own title, a page per live listing with its title,
// text and photo, "noindex" on signed-in pages, a real 404, robots.txt and
// a sitemap. Vercel serves a file before the vercel.json rewrites, so these
// replace the shared index.html only where one exists. Public, RLS-filtered
// data only, read with the anon key like any visitor; if the database
// cannot be reached the listing pages are skipped and the build still works.
const site = siteUrl(process.env);
const locale = JSON.parse(fs.readFileSync(path.join(root, 'src', 'i18n', 'locales', 'sq.json'), 'utf8'));
const description = locale.seo.siteDescription;
const shell = fs.readFileSync(path.join(out, 'index.html'), 'utf8');
const write = (rel, html) => {
  fs.mkdirSync(path.dirname(path.join(out, rel)), { recursive: true });
  fs.writeFileSync(path.join(out, rel), html);
};
for (const p of PUBLIC_PAGES) {
  write(p.file, applyHead(shell, { title: p.title(locale), description: p.description?.(locale) ?? description, // index.html is also the fallback for every address without its own file
  // (vercel.json rewrites), so it names no canonical address of its own.
  url: site && p.path !== '/' ? `${site}${p.path}` : null, image: site ? `${site}/og-image.png` : null, hreflang: true, heroPreload: p.path === '/' }));
}
for (const p of PRIVATE_PAGES) write(`${p}.html`, applyHead(shell, { title: locale.seo.siteTitle, description, noindex: true }));
write('404.html', applyHead(shell, { title: locale.seo.siteTitle, description, noindex: true }));

async function activeListings() {
  const base = (process.env.EXPO_PUBLIC_SUPABASE_URL || process.env.VITE_SUPABASE_URL || '').trim().replace(/\/+$/, '');
  const key = (process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY || '').trim();
  if (!base.startsWith('https://') || !key) throw new Error('Supabase URL / anon key not set');
  const rows = [];
  // A response holds at most 1000 rows, so page through.
  for (let offset = 0; offset < 50000; offset += 1000) {
    const res = await fetch(
      `${base}/rest/v1/properties?select=id,owner_id,title,title_i18n,description,description_i18n,city,image_urls,updated_at&status=eq.active&order=updated_at.desc&limit=1000&offset=${offset}`,
      { headers: { apikey: key }, signal: AbortSignal.timeout(10000) },
    );
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const batch = await res.json();
    rows.push(...batch);
    if (batch.length < 1000) break;
  }
  return rows.filter((r) => isUuid(r.id));
}
let listings = [];
if (site) {
  try {
    listings = await activeListings();
  } catch (e) {
    console.warn(`build-website: listing pages skipped (${e.message})`);
  }
  // No file per listing: /property/:id goes to api/meta.js, which writes the
  // head on request, so a listing posted after this deploy is not generic.
  fs.writeFileSync(path.join(out, 'sitemap.xml'), sitemapXml(site, listings));
} else {
  console.warn('build-website: no site address (SITE_URL / VERCEL_PROJECT_PRODUCTION_URL); listing pages and sitemap skipped');
}
fs.writeFileSync(path.join(out, 'robots.txt'), robotsTxt(site));
console.log(`build-website: wrote ${path.relative(root, out)} (site + ${PAGES.map((p) => p.slug).join(', ')}, ${PUBLIC_PAGES.length} public and ${PRIVATE_PAGES.length} private heads, ${listings.length} listings in the sitemap, 404, robots${site ? ', sitemap' : ''})`);
