// Pure helpers for scripts/build-website.mjs and api/meta.js: the HTML that
// search engines and link previews read before the site's JavaScript runs.
// No I/O, so tests/websiteSeo.test.mjs can check them.

import { BEACHES, CITY_SLUGS, HIGHLIGHT_CITIES } from '../../src/features/properties/lib/discovery.js';
import { DEFAULT_LANGUAGE, LANGUAGES, isLanguage } from '../../i18n/languages.js';

export const SITE_NAME = 'Shtëpia.ime';

const escapeAttr = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const escapeText = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const clean = (s) => String(s ?? '').replace(/\s+/g, ' ').trim();
const lookup = (obj, key) => key.split('.').reduce((o, k) => (o == null ? o : o[k]), obj);

/** Only real listing / profile ids become file names or sitemap entries. */
export const isUuid = (id) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(String(id));

/**
 * The site's public address: SITE_URL or EXPO_PUBLIC_SITE_URL when set, else
 * the production domain Vercel exposes to every build. Null when none is
 * known (a local build), and the absolute-URL outputs are then skipped.
 */
export function siteUrl(env) {
  const explicit = clean(env.SITE_URL || env.EXPO_PUBLIC_SITE_URL).replace(/\/+$/, '');
  if (explicit.startsWith('https://')) return explicit;
  const host = clean(env.VERCEL_PROJECT_PRODUCTION_URL).replace(/^https?:\/\//, '').replace(/\/+$/, '');
  return host ? `https://${host}` : null;
}

/** Public pages written as their own HTML file, with the title each page sets in the browser. */
export const PUBLIC_PAGES = [
  { path: '/', file: 'index.html', title: (sq) => `${SITE_NAME} | ${lookup(sq, 'site.hero.title')} ${lookup(sq, 'site.hero.titleEm')}` },
  { path: '/search', file: 'search.html', title: (sq) => `${lookup(sq, 'search.title')} | ${SITE_NAME}` },
  { path: '/agents', file: 'agents.html', title: (sq) => `${lookup(sq, 'agents.headlinePre')} ${lookup(sq, 'agents.headlineEm')} | ${SITE_NAME}` },
  { path: '/wanted', file: 'wanted.html', title: (sq) => `${lookup(sq, 'wanted.boardPre')} ${lookup(sq, 'wanted.boardEm')} | ${SITE_NAME}` },
  { path: '/guide', file: 'guide.html', title: (sq) => `${lookup(sq, 'legal.buyingGuide')} | ${SITE_NAME}` },
  { path: '/pricing', file: 'pricing.html', title: (sq) => `${lookup(sq, 'pricing.title')} | ${SITE_NAME}` },
  // Each city's own page, with its own title and description for search results.
  ...HIGHLIGHT_CITIES.map((city) => ({
    path: `/city/${CITY_SLUGS[city]}`,
    file: `city/${CITY_SLUGS[city]}.html`,
    title: (sq) => `${lookup(sq, 'web.city.title').replace('{{city}}', city)} | ${SITE_NAME}`,
    description: (sq) => lookup(sq, 'web.city.lead').replace('{{city}}', city),
  })),
  { path: '/mortgage', file: 'mortgage.html', title: (sq) => `${lookup(sq, 'mortgage.title')} | ${SITE_NAME}`, description: (sq) => lookup(sq, 'mortgage.lead') },
  { path: '/credits', file: 'credits.html', title: (sq) => `${lookup(sq, 'site.footer.photoCredits')} | ${SITE_NAME}`, description: (sq) => lookup(sq, 'credits.lead') },
  { path: '/exchange', file: 'exchange.html', title: (sq) => `${lookup(sq, 'exchange.title')} | ${SITE_NAME}`, description: (sq) => lookup(sq, 'exchange.lead') },
  { path: '/beaches', file: 'beaches.html', title: (sq) => `${lookup(sq, 'beach.indexTitle')} | ${SITE_NAME}`, description: (sq) => lookup(sq, 'beach.indexLead') },
  // Each beach's own page: the sea is what people search for.
  ...BEACHES.map((b) => ({
    path: `/beach/${b.slug}`,
    file: `beach/${b.slug}.html`,
    title: (sq) => `${lookup(sq, 'beach.title').replace('{{beach}}', b.name)} | ${SITE_NAME}`,
    description: (sq) => lookup(sq, 'beach.lead').replace('{{beach}}', b.name).replace('{{city}}', b.city),
  })),
];

/** Pages for a signed-in person, or sign-in itself: never listed by search engines. */
export const PRIVATE_PAGES = [
  'login', 'signup', 'forgot-password', 'account', 'favorites', 'messages', 'viewings', 'compare',
  'saved-searches', 'notifications', 'my-listings', 'listing/new', 'listing/import', 'agent-dashboard',
  'leads', 'performance', 'blocked-users', 'moderation', 'assistant', 'matches',
];

/** Prefixes robots.txt asks crawlers to skip (the private pages and their sub-pages). */
export const ROBOTS_DISALLOW = [
  '/login', '/signup', '/forgot-password', '/account', '/favorites', '/messages', '/viewings', '/compare',
  '/saved-searches', '/notifications', '/my-listings', '/listing/', '/agent-dashboard', '/leads',
  '/performance', '/blocked-users', '/moderation', '/assistant', '/matches', '/api/', '/auth/',
];

/** Open Graph locale per language. */
export const OG_LOCALES = { sq: 'sq_AL', en: 'en_GB', de: 'de_DE', it: 'it_IT', es: 'es_ES', pl: 'pl_PL', ru: 'ru_RU', fr: 'fr_FR' };

/** A page's address in one language: Albanian is the plain address, the others add ?lang= (website/src/i18n.js reads it). */
export const langUrl = (url, lang) => (!isLanguage(lang) || lang === DEFAULT_LANGUAGE ? url : `${url}?lang=${lang}`);

/** The hreflang set for a page: one link per language plus x-default (the Albanian page). */
export const alternates = (url) => [
  ...LANGUAGES.map((lang) => ({ hreflang: lang, href: langUrl(url, lang) })),
  { hreflang: 'x-default', href: url },
];

const httpsImages = (urls) => (Array.isArray(urls) ? urls.filter((u) => typeof u === 'string' && u.startsWith('https://')) : []);
const pick = (i18n, lang, plain) => clean(i18n?.[lang] || i18n?.[DEFAULT_LANGUAGE] || plain);

/** Head values for one listing: "<title> - <city> | Shtëpia.ime", its text and first photo, in `lang` when translated. */
export function listingHead(row, { site, fallbackDescription, lang = DEFAULT_LANGUAGE }) {
  const title = pick(row.title_i18n, lang, row.title);
  const city = clean(row.city);
  const full = `${title ? (city ? `${title} - ${city}` : title) : SITE_NAME} | ${SITE_NAME}`;
  const description = pick(row.description_i18n, lang, row.description).slice(0, 160) || fallbackDescription;
  const image = httpsImages(row.image_urls)[0] ?? null;
  return { title: full, description, url: `${site}/property/${row.id}`, image, type: 'article' };
}

/** schema.org RealEstateListing for a listing page (search engines' rich results). */
export function listingJsonLd(row, head, lang = DEFAULT_LANGUAGE) {
  const price = Number(row.price);
  const images = httpsImages(row.image_urls).slice(0, 5);
  return {
    '@context': 'https://schema.org',
    '@type': 'RealEstateListing',
    name: head.title.replace(` | ${SITE_NAME}`, ''),
    description: head.description,
    url: langUrl(head.url, lang),
    inLanguage: lang,
    ...(images.length ? { image: images } : {}),
    ...(row.created_at ? { datePosted: String(row.created_at).slice(0, 10) } : {}),
    ...(row.city
      ? { contentLocation: { '@type': 'Place', address: { '@type': 'PostalAddress', addressLocality: clean(row.city), addressCountry: 'AL' } } }
      : {}),
    ...(Number.isFinite(price) && price > 0
      ? { offers: { '@type': 'Offer', price, priceCurrency: row.currency || 'EUR', availability: 'https://schema.org/InStock' } }
      : {}),
  };
}

/**
 * Head values for a public profile (a public_profile() row). `strings` are the
 * page language's publicProfile.agent and publicProfile.published texts.
 */
export function profileHead(row, { site, path, strings, fallbackDescription }) {
  const name = clean(row.full_name) || SITE_NAME;
  const agency = row.kind === 'agent' ? clean(row.agency_name) : '';
  const count = Number(row.listing_count) || 0;
  const parts = [
    row.kind === 'agent' ? strings.agent : '',
    agency,
    count > 0 ? String(strings.published).replace('{{n}}', String(count)) : '',
  ].filter(Boolean);
  // The photo only for agents: public_profile() shows a client's photo only
  // to people they talk to, so a link preview must not either.
  const image = row.kind === 'agent' && typeof row.avatar_url === 'string' && row.avatar_url.startsWith('https://') ? row.avatar_url : null;
  return {
    title: `${agency ? `${name} - ${agency}` : name} | ${SITE_NAME}`,
    description: parts.join(' · ') || fallbackDescription,
    url: `${site}${path}`,
    image,
    type: 'profile',
  };
}

/** schema.org RealEstateAgent for an agent's page; clients get none (they are people, not businesses). */
export function profileJsonLd(row, head, lang = DEFAULT_LANGUAGE) {
  if (row.kind !== 'agent') return null;
  const agency = clean(row.agency_name);
  return {
    '@context': 'https://schema.org',
    '@type': 'RealEstateAgent',
    name: clean(row.full_name) || SITE_NAME,
    url: langUrl(head.url, lang),
    ...(head.image ? { image: head.image } : {}),
    ...(clean(row.phone) ? { telephone: clean(row.phone) } : {}),
    ...(agency ? { parentOrganization: { '@type': 'Organization', name: agency } } : {}),
    areaServed: { '@type': 'Country', name: 'Albania' },
  };
}

/**
 * Puts a page's own head into the built index.html: title, description,
 * canonical, Open Graph and Twitter tags (absolute URLs, which link previews
 * need), and "noindex" for private pages. Replacements are functions so "$&"
 * or "$'" in a listing's text stays literal.
 */
export function applyHead(html, head) {
  const lang = isLanguage(head.lang) ? head.lang : DEFAULT_LANGUAGE;
  // The page's own address in the language served: canonical and og:url
  // name that variant, as hreflang requires.
  const self = head.url ? langUrl(head.url, lang) : null;
  let out = html
    .replace(/<title>[^<]*<\/title>/, () => `<title>${escapeText(head.title)}</title>`)
    .replace(/<meta name="description" content="[^"]*"\s*\/?>/, () => `<meta name="description" content="${escapeAttr(head.description)}" />`)
    // Anything an earlier applyHead wrote: api/meta.js starts from a built page.
    .replace(/\s*<meta property="og:(?:image|type|title|description|url|locale)" content="[^"]*"\s*\/?>/g, '')
    .replace(/\s*<meta name="(?:robots|twitter:card)" content="[^"]*"\s*\/?>/g, '')
    .replace(/\s*<link rel="(?:canonical|alternate)"[^>]*>/g, '')
    .replace(/\s*<script type="application\/ld\+json">[\s\S]*?<\/script>/g, '');
  // Only Home shows the hero photo; on every other page its preload was a
  // wasted download (Chrome: "preloaded but not used"), slowest on phones.
  if (!head.heroPreload) out = out.replace(/\s*<link rel="preload" as="image" href="\/images\/hero-[^"]*"[^>]*>/, '');
  if (lang !== DEFAULT_LANGUAGE) out = out.replace(/<html lang="[^"]*"/, () => `<html lang="${lang}"`);
  const tags = [
    head.noindex ? '<meta name="robots" content="noindex, nofollow" />' : '',
    self && !head.noindex ? `<link rel="canonical" href="${escapeAttr(self)}" />` : '',
    ...(head.url && !head.noindex && head.hreflang
      ? alternates(head.url).map((a) => `<link rel="alternate" hreflang="${a.hreflang}" href="${escapeAttr(a.href)}" />`)
      : []),
    `<meta property="og:type" content="${head.type || 'website'}" />`,
    `<meta property="og:title" content="${escapeAttr(head.title)}" />`,
    `<meta property="og:description" content="${escapeAttr(head.description)}" />`,
    self ? `<meta property="og:url" content="${escapeAttr(self)}" />` : '',
    head.image ? `<meta property="og:image" content="${escapeAttr(head.image)}" />` : '',
    `<meta property="og:locale" content="${OG_LOCALES[lang]}" />`,
    `<meta name="twitter:card" content="${head.image ? 'summary_large_image' : 'summary'}" />`,
    // "<" escaped so text from a listing can never close the script tag.
    head.jsonLd ? `<script type="application/ld+json">${JSON.stringify(head.jsonLd).replace(/</g, '\\u003c')}</script>` : '',
  ].filter(Boolean).join('\n    ');
  return out.replace('</head>', () => `    ${tags}\n  </head>`);
}

export function sitemapXml(site, listings) {
  const url = (loc, lastmod) => `  <url><loc>${escapeText(site + loc)}</loc>${lastmod ? `<lastmod>${String(lastmod).slice(0, 10)}</lastmod>` : ''}</url>`;
  const owners = [...new Set(listings.map((l) => l.owner_id).filter(isUuid))];
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...PUBLIC_PAGES.map((p) => url(p.path === '/' ? '' : p.path)),
    ...['/privacy', '/terms', '/cookies'].map((p) => url(p)),
    ...listings.filter((l) => isUuid(l.id)).map((l) => url(`/property/${l.id}`, l.updated_at)),
    ...owners.map((id) => url(`/user/${id}`)),
    '</urlset>',
    '',
  ].join('\n');
}

export function robotsTxt(site) {
  return ['User-agent: *', 'Allow: /', ...ROBOTS_DISALLOW.map((r) => `Disallow: ${r}`), '', ...(site ? [`Sitemap: ${site}/sitemap.xml`, ''] : [])].join('\n');
}
