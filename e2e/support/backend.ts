import type { Page, Route } from '@playwright/test';

import { AGENT, CHAT_CLIENT, CONVERSATIONS, LISTINGS, PERFORMANCE_REPORT, SAVED_SEARCHES, type Listing } from './fixtures';

// A stand-in for Supabase, served from inside the browser. The app under test
// is built against https://e2e.supabase.co, which does not exist, and every
// request to it is answered here, so a test can never read or write
// production data. Anything else off-site is blocked.

export const SUPABASE_HOST = 'e2e.supabase.co';

// Stand-in for listing photos, map tiles and storage objects.
const IMAGE = { status: 200, contentType: 'image/svg+xml', body: '<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64"><rect width="64" height="64" fill="#b49678"/></svg>' };

const CORS = { 'access-control-allow-origin': '*', 'access-control-expose-headers': 'content-range' };

const like = (needle: string) => needle.replace(/[*%]/g, '').toLowerCase();

// PostgREST logic trees, as the price range sends them
// (src/features/properties/lib/priceRange.js):
// or=(and(currency.eq.ALL,price.lte.19600000),and(currency.is.null,…),…).
// Only the operators the apps put inside one; NOT IN is never true for NULL,
// as in SQL.
function splitTop(s: string): string[] {
  const parts: string[] = [];
  let depth = 0;
  let cur = '';
  for (const ch of s) {
    if (ch === '(') depth++;
    if (ch === ')') depth--;
    if (ch === ',' && depth === 0) {
      parts.push(cur);
      cur = '';
    } else cur += ch;
  }
  if (cur) parts.push(cur);
  return parts;
}

function holds(row: Listing, cond: string): boolean {
  if (cond.startsWith('and(')) return splitTop(cond.slice(4, -1)).every((c) => holds(row, c));
  if (cond.startsWith('or(')) return splitTop(cond.slice(3, -1)).some((c) => holds(row, c));
  const [column, ...rest] = cond.split('.');
  let op = rest.shift();
  const negated = op === 'not';
  if (negated) op = rest.shift();
  const value = rest.join('.');
  const v = row[column];
  if (op === 'is') return value === 'null' && v == null;
  if (v == null) return false;
  let r: boolean;
  if (op === 'eq') r = String(v) === value;
  else if (op === 'gte') r = Number(v) >= Number(value);
  else if (op === 'lte') r = Number(v) <= Number(value);
  else if (op === 'in') r = value.slice(1, -1).split(',').includes(String(v));
  // Partial city/title search: or=(city.ilike.*tir*,title.ilike.*tir*).
  else if (op === 'ilike') r = String(v).toLowerCase().includes(like(value));
  else throw new Error(`fake backend: operator not handled in or=(): ${op}`);
  return negated ? !r : r;
}

function filter(rows: Listing[], params: URLSearchParams): Listing[] {
  let out = [...rows];
  for (const [column, expr] of params) {
    if (['select', 'order', 'limit', 'offset'].includes(column)) continue;
    if (column === 'or') {
      out = out.filter((r) => splitTop(expr.slice(1, -1)).some((c) => holds(r, c)));
      continue;
    }
    const dot = expr.indexOf('.');
    const op = expr.slice(0, dot);
    const value = expr.slice(dot + 1);
    const field = (r: Listing) => r[column];
    if (op === 'eq') out = out.filter((r) => String(field(r)) === value);
    if (op === 'in') {
      const ids = value.replace(/[()"]/g, '').split(',');
      out = out.filter((r) => ids.includes(String(field(r))));
    }
    if (op === 'ilike') out = out.filter((r) => String(field(r) ?? '').toLowerCase().includes(like(value)));
    // contains, as .contains() sends it: features=cs.{balcony,pool}
    if (op === 'cs') {
      const wanted = value.replace(/[{}"]/g, '').split(',');
      out = out.filter((r) => wanted.every((w) => ((field(r) as string[] | null) ?? []).includes(w)));
    }
    if (op === 'gte') out = out.filter((r) => Number(field(r)) >= Number(value));
    if (op === 'lte') out = out.filter((r) => Number(field(r)) <= Number(value));
  }
  const order = params.get('order');
  if (order) {
    // "created_at.desc,id.asc": the first column decides; the id tiebreak
    // never matters for fixtures, which have no ties.
    const [column, direction] = order.split(',')[0].split('.');
    // Numbers as numbers: as strings, a 450 rent sorts above a 100000 sale.
    const before = (x: unknown, y: unknown) => (typeof x === 'number' && typeof y === 'number' ? x < y : String(x) < String(y));
    out.sort((a, b) => (before(a[column], b[column]) ? -1 : 1) * (direction === 'desc' ? -1 : 1));
  }
  return out;
}

function json(route: Route, status: number, body: unknown, headers: Record<string, string> = {}) {
  return route.fulfill({ status, contentType: 'application/json', headers: { ...CORS, ...headers }, body: JSON.stringify(body) });
}

async function properties(route: Route, url: URL, store: Listing[], writes: Write[]) {
  const req = route.request();
  const rows = filter(store, url.searchParams);
  if (req.method() === 'PATCH') {
    // An update changes this page's copy of the rows, so the app sees its own
    // edit on the next read. Tests read what was sent from `writes`.
    const body = req.postDataJSON() as Record<string, unknown>;
    writes.push({ table: 'properties', method: 'PATCH', query: url.search, body });
    for (const row of rows) Object.assign(row, body);
    return route.fulfill({ status: 204, headers: CORS, body: '' });
  }
  if (req.method() === 'DELETE') {
    // A delete removes the rows from this page's copy, so the app's next read
    // no longer finds them.
    writes.push({ table: 'properties', method: 'DELETE', query: url.search, body: {} });
    for (const row of rows) store.splice(store.indexOf(row), 1);
    return route.fulfill({ status: 204, headers: CORS, body: '' });
  }
  if (req.method() === 'HEAD') return route.fulfill({ status: 200, headers: { ...CORS, 'content-range': `*/${rows.length}` }, body: '' });

  const offset = Number(url.searchParams.get('offset') ?? 0);
  const limit = url.searchParams.get('limit');
  const page = limit ? rows.slice(offset, offset + Number(limit)) : rows.slice(offset);
  if ((req.headers()['accept'] ?? '').includes('vnd.pgrst.object')) {
    return page[0] ? json(route, 200, page[0]) : json(route, 406, { code: 'PGRST116', message: 'JSON object requested, multiple (or no) rows returned' });
  }
  const range = page.length ? `${offset}-${offset + page.length - 1}` : '*';
  return json(route, 200, page, { 'content-range': `${range}/${rows.length}` });
}

async function profiles(route: Route, url: URL, writes: Write[]) {
  const method = route.request().method();
  if (method !== 'GET' && method !== 'HEAD') {
    let body: Record<string, unknown> = {};
    try { body = route.request().postDataJSON() ?? {}; } catch { /* no body */ }
    writes.push({ table: 'profiles', method, query: url.search, body });
    return route.fulfill({ status: 204, headers: CORS, body: '' });
  }
  // The agencies directory asks for many at once: id=in.(a,b,c).
  const inList = /^in\.\((.*)\)$/.exec(url.searchParams.get('id') ?? '');
  if (inList) {
    const ids = inList[1].replace(/"/g, '').split(',');
    const found = new Map(LISTINGS.flatMap((l) => (l.agent && ids.includes(l.agent.id) ? [[l.agent.id, l.agent] as const] : [])));
    return json(route, 200, [...found.values()]);
  }
  const id = (url.searchParams.get('id') ?? '').replace(/^eq\./, '');
  const agent = LISTINGS.map((l) => l.agent).find((a) => a?.id === id);
  const row = agent ? { ...agent, role: 'agent' } : null;
  if ((route.request().headers()['accept'] ?? '').includes('vnd.pgrst.object')) {
    return row ? json(route, 200, row) : json(route, 406, { code: 'PGRST116' });
  }
  return json(route, 200, row ? [row] : []);
}

/** A write the app sent to the fake backend. */
export type Write = { table: string; method: string; query: string; body: Record<string, unknown> };

/**
 * The signed-in user, when a test signs in: the fixtures' agent, who owns the
 * agent listings. The session goes into localStorage before the app starts,
 * where supabase-js looks for it, so no sign-in request is ever made.
 */
export const SIGNED_IN_USER = {
  id: AGENT.id,
  aud: 'authenticated',
  role: 'authenticated',
  email: 'agent@example.com',
  user_metadata: { full_name: AGENT.full_name },
  app_metadata: { provider: 'email' },
  // A confirmed address: the apps refuse a session without one (signupCode.js).
  email_confirmed_at: '2026-01-01T00:00:00Z',
  created_at: '2026-01-01T00:00:00Z',
};

const base64url = (value: object) => btoa(JSON.stringify(value)).replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_');

export function fakeSession() {
  const expiresAt = Math.floor(Date.now() / 1000) + 3600 * 24;
  const accessToken = [
    base64url({ alg: 'HS256', typ: 'JWT' }),
    base64url({ sub: SIGNED_IN_USER.id, role: 'authenticated', aud: 'authenticated', exp: expiresAt }),
    'e2e-signature',
  ].join('.');
  return {
    access_token: accessToken,
    refresh_token: 'e2e-refresh',
    token_type: 'bearer',
    expires_in: 3600 * 24,
    expires_at: expiresAt,
    user: SIGNED_IN_USER,
  };
}

/** Where supabase-js keeps the session for https://e2e.supabase.co. */
export const SESSION_STORAGE_KEY = 'sb-e2e-auth-token';

export async function mockBackend(page: Page, { signedIn = false, writes = [] as Write[] } = {}) {
  // Each page edits its own copy, so one test's writes never leak into another.
  const store: Listing[] = LISTINGS.map((l) => ({ ...l }));

  // Realtime: accept the socket and stay silent, rather than letting the
  // client log a failed connection on every page.
  await page.routeWebSocket(/supabase\.co/, () => {});

  await page.route('**/*', async (route) => {
    const url = new URL(route.request().url());
    const method = route.request().method();
    if (url.hostname === 'localhost' || url.hostname === '127.0.0.1') return route.continue();
    if (method === 'OPTIONS') {
      return route.fulfill({ status: 204, headers: { ...CORS, 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' } });
    }

    if (url.hostname === SUPABASE_HOST) {
      if (url.pathname.startsWith('/storage/')) {
        if (method === 'GET' || method === 'HEAD') return route.fulfill(IMAGE);
        // A private file's temporary link (createSignedUrl), as Storage answers.
        if (method === 'POST' && url.pathname.startsWith('/storage/v1/object/sign/')) {
          const rest = url.pathname.slice('/storage/v1/object/sign/'.length);
          return json(route, 200, { signedURL: `/object/sign/${rest}?token=e2e` });
        }
        // Uploads and deletes are recorded as writes to "storage".
        let body: Record<string, unknown> = {};
        try { body = route.request().postDataJSON() ?? {}; } catch { /* binary upload */ }
        writes.push({ table: 'storage', method, query: url.pathname, body });
        return json(route, 200, method === 'DELETE' ? [] : { Key: url.pathname });
      }
      if (url.pathname === '/rest/v1/rpc/listing_publisher') {
        let body: { p_property?: string } = {};
        try { body = route.request().postDataJSON() ?? {}; } catch { /* no body */ }
        const listing = LISTINGS.find((l) => l.id === body.p_property);
        if (!listing) return json(route, 200, []);
        const agent = listing.agent;
        return json(route, 200, [{
          kind: agent ? 'agent' : 'client',
          full_name: agent?.full_name ?? null,
          phone: listing.contact_phone ?? agent?.phone ?? null,
          agency_name: agent?.agency_name ?? null,
        }]);
      }
      if (url.pathname === '/rest/v1/rpc/agent_directory') {
        // As migration 20261203091000: every agent account with its live
        // listing count, also one with none (the second, office-less agent).
        const live = store.filter((l) => l.agent_id === AGENT.id && l.status === 'active').length;
        return json(route, 200, [
          { id: AGENT.id, full_name: AGENT.full_name, agency_name: AGENT.agency_name, avatar_url: AGENT.avatar_url, role: 'agent', listings: live },
          { id: 'e2e00000-0000-4000-a000-0000000000a2', full_name: 'Agjent Pa Prona', agency_name: null, avatar_url: null, role: 'agent', listings: 0 },
        ]);
      }
      if (url.pathname === '/rest/v1/rpc/public_profile') {
        // As migration 20261111230117: an agent to anyone, a client to the
        // agent they talk to (signed in here) or to anyone when they publish an
        // active listing; never an office for a client.
        let body: { p_user?: string } = {};
        try { body = route.request().postDataJSON() ?? {}; } catch { /* no body */ }
        const who = body.p_user;
        const live = store.filter((l) => (l.owner_id === who || l.agent_id === who) && l.status === 'active');
        const agent = LISTINGS.map((l) => l.agent).find((a) => a?.id === who);
        if (agent) {
          return json(route, 200, [{ id: who, kind: 'agent', full_name: agent.full_name, avatar_url: agent.avatar_url, phone: agent.phone, agency_name: agent.agency_name, listing_count: live.length }]);
        }
        if (who === CHAT_CLIENT.id && signedIn) {
          return json(route, 200, [{ id: who, kind: 'client', full_name: CHAT_CLIENT.full_name, avatar_url: null, phone: CHAT_CLIENT.phone, agency_name: null, listing_count: live.length }]);
        }
        if (live.length > 0) {
          return json(route, 200, [{ id: who, kind: 'client', full_name: null, avatar_url: null, phone: (live[0].contact_phone as string | null) ?? null, agency_name: null, listing_count: live.length }]);
        }
        return json(route, 200, []);
      }
      if (url.pathname === '/rest/v1/rpc/my_wanted_leads') {
        // One buyer request in the first listing's city that fits it (migration
        // 20261129144210): never who asked.
        if (!signedIn) return json(route, 200, []);
        const mine = LISTINGS[0];
        return json(route, 200, [{
          wanted_id: 'e2e00000-0000-4000-c000-000000000001', city: mine.city, listing_type: mine.listing_type,
          max_price: null, min_bedrooms: null, notes: 'Familje me dy fëmijë, pranë shkollës',
          created_at: new Date(Date.now() - 3_600_000).toISOString(), property_ids: [mine.id],
        }]);
      }
      if (url.pathname === '/rest/v1/rpc/offer_wanted_match') {
        if (!signedIn) return json(route, 401, { code: '42501', message: 'sign in first' });
        let body: Record<string, unknown> = {};
        try { body = route.request().postDataJSON() ?? {}; } catch { /* no body */ }
        writes.push({ table: 'rpc/offer_wanted_match', method, query: url.search, body });
        return json(route, 200, CONVERSATIONS[0].id);
      }
      if (url.pathname === '/rest/v1/rpc/my_performance_report') {
        // Like the database: agents only, and the arguments are recorded so a
        // test can check no agent id is ever sent.
        if (!signedIn) return json(route, 401, { code: '42501', message: 'performance reports are for agents only' });
        let body: Record<string, unknown> = {};
        try { body = route.request().postDataJSON() ?? {}; } catch { /* no body */ }
        writes.push({ table: 'rpc/my_performance_report', method, query: url.search, body });
        return json(route, 200, PERFORMANCE_REPORT);
      }
      if (url.pathname.startsWith('/rest/v1/properties')) return properties(route, url, store, writes);
      if (url.pathname.startsWith('/rest/v1/profiles')) return profiles(route, url, writes);
      if (url.pathname.startsWith('/rest/v1/')) {
        const table = url.pathname.split('/')[3];
        if (method !== 'GET' && method !== 'HEAD') {
          // Every other write (reports, blocks, activity…) is recorded and accepted.
          let body: Record<string, unknown> = {};
          try { body = route.request().postDataJSON() ?? {}; } catch { /* no body (DELETE) */ }
          writes.push({ table, method, query: url.search, body });
          return route.fulfill({ status: method === 'POST' ? 201 : 204, headers: CORS, body: '' });
        }
        if (table === 'conversations' && signedIn) {
          // Like PostgREST: honour ?id=eq.<id>, and answer a .single() request
          // (Accept: vnd.pgrst.object) with one row, or 406 when none match.
          const id = (url.searchParams.get('id') ?? '').replace(/^eq\./, '');
          const rows = id ? CONVERSATIONS.filter((c) => c.id === id) : CONVERSATIONS;
          if ((route.request().headers()['accept'] ?? '').includes('vnd.pgrst.object')) {
            return rows[0] ? json(route, 200, rows[0]) : json(route, 406, { code: 'PGRST116' });
          }
          return json(route, 200, rows);
        }
        if (table === 'saved_searches' && signedIn) return json(route, 200, SAVED_SEARCHES);
        // Fixed daily rates (units per 1 EUR), so the currency converter has numbers to check.
        if (table === 'exchange_rates') {
          return json(route, 200, [
            { currency: 'ALL', per_eur: 100, source: 'test', updated_at: '2026-12-01T06:15:00+00:00' },
            { currency: 'USD', per_eur: 1.25, source: 'test', updated_at: '2026-12-01T06:15:00+00:00' },
            { currency: 'GBP', per_eur: 0.8, source: 'test', updated_at: '2026-12-01T06:15:00+00:00' },
          ]);
        }
        return json(route, 200, []);
      }
      // Signed out: there is no session, and every sign-in attempt fails.
      if (url.pathname.startsWith('/auth/v1/user')) {
        return signedIn ? json(route, 200, SIGNED_IN_USER) : json(route, 401, { msg: 'no session' });
      }
      if (url.pathname.startsWith('/auth/v1/')) return json(route, 400, { error: 'invalid_grant', error_description: 'Invalid login credentials' });
      // The AI and translation functions are "down": the app must degrade,
      // not break. Tests ignore console noise from these on purpose.
      if (url.pathname.startsWith('/functions/v1/')) return json(route, 503, { error: 'ai_unavailable' });
      return route.fulfill({ status: 404, headers: CORS, body: '' });
    }

    if (/unsplash\.com|tile\.openstreetmap|basemaps\.cartocdn/.test(url.hostname)) {
      return route.fulfill(IMAGE);
    }
    // index.html loads leaflet.css from unpkg with an integrity hash, so it has
    // to be the exact file; the installed package is the same version.
    if (url.hostname === 'unpkg.com' && url.pathname.endsWith('/leaflet.css')) {
      return route.fulfill({ status: 200, contentType: 'text/css', headers: CORS, path: 'node_modules/leaflet/dist/leaflet.css' });
    }
    // Web fonts: an empty stylesheet, so text renders in the fallback font.
    if (url.hostname === 'fonts.googleapis.com') return route.fulfill({ status: 200, contentType: 'text/css', body: '' });
    // Anything else external is an unexpected dependency; blocking it makes
    // the console-error check flag it.
    return route.abort();
  });
}

/** Requests the mock fails on purpose; console errors about them are expected. */
export const isSimulatedFailure = (url: string) =>
  url.includes(`${SUPABASE_HOST}/functions/v1/`) || url.includes(`${SUPABASE_HOST}/auth/v1/`);
