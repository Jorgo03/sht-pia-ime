import { test } from 'node:test';
import assert from 'node:assert/strict';
import { headFor, ownOrigin } from '../api/meta.js';
import { alternates, applyHead, langUrl } from '../scripts/website/seo.mjs';

const id = 'd0f83054-7416-4ee8-b141-2a52b8b7a20f';
const site = 'https://a.al';
const shell = '<!doctype html><html lang="sq"><head>\n<title>Home</title>\n<meta name="description" content="home" />\n'
  + '<meta property="og:title" content="old" />\n<link rel="canonical" href="https://a.al/x" />\n</head><body></body></html>';
const listing = {
  id, title: 'Vilë', title_i18n: { sq: 'Vilë', en: 'Villa' }, description: 'Me pamje', description_i18n: { en: 'With a view' },
  city: 'Vlorë', price: 250000, currency: 'EUR', image_urls: ['https://img/1.jpg'], created_at: '2026-11-01T10:00:00Z',
};

test('a listing head in English: translated title, its own address, hreflang for every language, RealEstateListing', () => {
  const head = headFor('property', id, listing, { site, lang: 'en' });
  const html = applyHead(shell, head);
  assert.match(html, /<title>Villa - Vlorë \| Shtëpia.ime<\/title>/);
  assert.match(html, /<html lang="en"/);
  assert.match(html, /rel="canonical" href="https:\/\/a.al\/property\/d0f83054-7416-4ee8-b141-2a52b8b7a20f\?lang=en"/);
  assert.equal((html.match(/rel="alternate" hreflang=/g) || []).length, 9);
  assert.match(html, /hreflang="x-default" href="https:\/\/a.al\/property\/d0f83054-7416-4ee8-b141-2a52b8b7a20f"/);
  assert.match(html, /og:locale" content="en_GB"/);
  const ld = JSON.parse(html.match(/<script type="application\/ld\+json">(.*)<\/script>/)[1]);
  assert.equal(ld['@type'], 'RealEstateListing');
  assert.equal(ld.offers.price, 250000);
  assert.equal(ld.offers.priceCurrency, 'EUR');
  // What the built page carried before is gone, not doubled.
  assert.doesNotMatch(html, /content="old"/);
  assert.equal((html.match(/rel="canonical"/g) || []).length, 1);
});

test('text from a listing cannot close the structured-data script', () => {
  const head = headFor('property', id, { ...listing, title: '</script><script>alert(1)</script>' }, { site, lang: 'sq' });
  const html = applyHead(shell, head);
  assert.equal((html.match(/<\/script>/g) || []).length, 1);
});

test('an agent gets RealEstateAgent with agency and photo; a client gets no photo and no structured data', () => {
  const agent = { id, kind: 'agent', full_name: 'Ana Dema', agency_name: 'Future Home', avatar_url: 'https://img/a.jpg', phone: '+355 69 000', listing_count: 3 };
  const a = applyHead(shell, headFor('agent', id, agent, { site, lang: 'sq' }));
  assert.match(a, /<title>Ana Dema - Future Home \| Shtëpia.ime<\/title>/);
  assert.match(a, /og:image" content="https:\/\/img\/a.jpg"/);
  assert.match(a, /"@type":"RealEstateAgent"/);
  assert.match(a, /"parentOrganization":\{"@type":"Organization","name":"Future Home"\}/);
  const client = { ...agent, kind: 'client', agency_name: null };
  const c = applyHead(shell, headFor('user', id, client, { site, lang: 'sq' }));
  assert.doesNotMatch(c, /og:image/);
  assert.doesNotMatch(c, /ld\+json/);
  assert.doesNotMatch(c, /\+355/);
});

test('no row (missing or not public) gives no head', () => {
  assert.equal(headFor('property', id, null, { site, lang: 'sq' }), null);
});

test('the function only fetches the page from its own deployment, never a caller-chosen host', () => {
  const env = { VERCEL_URL: 'app-abc.vercel.app', VERCEL_PROJECT_PRODUCTION_URL: 'shtepia.al' };
  assert.equal(ownOrigin({ headers: { host: 'shtepia.al' } }, env), 'https://shtepia.al');
  assert.equal(ownOrigin({ headers: { host: 'evil.example' } }, env), 'https://app-abc.vercel.app');
  assert.equal(ownOrigin({ headers: { host: 'localhost:4175' } }, env), 'http://localhost:4175');
  assert.equal(ownOrigin({ headers: { host: 'evil.example' } }, {}), null);
});

test('language addresses: Albanian is the plain address', () => {
  assert.equal(langUrl('https://a.al/p', 'sq'), 'https://a.al/p');
  assert.equal(langUrl('https://a.al/p', 'de'), 'https://a.al/p?lang=de');
  assert.equal(langUrl('https://a.al/p', 'xx'), 'https://a.al/p');
  assert.equal(alternates('https://a.al/p').at(-1).hreflang, 'x-default');
});
