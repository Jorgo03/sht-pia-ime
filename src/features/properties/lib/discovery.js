// Home's "by city" and "agencies" rails. Pure, for `npm test`; the phone app
// imports it through discovery.d.ts.

/** The cities offered as tiles. Each is one small query, so the list is short. */
export const HIGHLIGHT_CITIES = ['Tiranë', 'Durrës', 'Vlorë', 'Sarandë', 'Shkodër', 'Korçë', 'Elbasan', 'Fier']

/**
 * Each city's landmark photo, by file name: website/public/images/cities/<slug>.webp
 * and assets/images/cities/<slug>.webp (sources in website/public/images/CREDITS.md).
 */
export const CITY_SLUGS = {
  'Tiranë': 'tirane',
  'Durrës': 'durres',
  'Vlorë': 'vlore',
  'Sarandë': 'sarande',
  'Shkodër': 'shkoder',
  'Korçë': 'korce',
  'Elbasan': 'elbasan',
  'Fier': 'fier',
}

/**
 * The beaches with their own page (/beach/<slug>): each is a zone of its town
 * in the location data (data/albania-locations.json), so its listings are the
 * town's listings in that zone. Grouped by coast, north to south. Place names,
 * the same in every language.
 */
export const BEACHES = Object.freeze([
  { slug: 'shengjin', name: 'Shëngjin', city: 'Lezhë', zone: 'Shëngjin' },
  { slug: 'currila', name: 'Currila', city: 'Durrës', zone: 'Currila' },
  { slug: 'plazhi-durres', name: 'Plazhi i Durrësit', city: 'Durrës', zone: 'Plazh' },
  { slug: 'golem', name: 'Golem', city: 'Kavajë', zone: 'Golem' },
  { slug: 'mali-i-robit', name: 'Mali i Robit', city: 'Kavajë', zone: 'Mali i Robit' },
  { slug: 'qerret', name: 'Qerret', city: 'Kavajë', zone: 'Qerret' },
  { slug: 'spille', name: 'Spille', city: 'Rrogozhinë', zone: 'Spille' },
  { slug: 'lungomare', name: 'Lungomare', city: 'Vlorë', zone: 'Lungomare' },
  { slug: 'uji-i-ftohte', name: 'Uji i Ftohtë', city: 'Vlorë', zone: 'Uji i Ftohtë' },
  { slug: 'radhime', name: 'Radhimë', city: 'Vlorë', zone: 'Radhimë' },
  { slug: 'orikum', name: 'Orikum', city: 'Vlorë', zone: 'Orikum' },
  { slug: 'palase', name: 'Palasë', city: 'Himarë', zone: 'Palasë' },
  { slug: 'dhermi', name: 'Dhërmi', city: 'Himarë', zone: 'Dhërmi' },
  { slug: 'jale', name: 'Jalë', city: 'Himarë', zone: 'Jalë' },
  { slug: 'borsh', name: 'Borsh', city: 'Himarë', zone: 'Borsh' },
  { slug: 'ksamil', name: 'Ksamil', city: 'Sarandë', zone: 'Ksamil' },
].map(Object.freeze))

/** The beach a /beach/<slug> address names, or null. */
export function beachForSlug(slug) {
  return BEACHES.find((b) => b.slug === slug) ?? null
}

/** The city a /city/<slug> address names, or null for an unknown one. */
export function cityForSlug(slug) {
  return HIGHLIGHT_CITIES.find((city) => CITY_SLUGS[city] === slug) ?? null
}

/** Live listings per agent, from `{ agent_id }` rows, most listings first. */
export function tallyAgents(rows) {
  const counts = new Map()
  for (const { agent_id: id } of rows ?? []) {
    if (id) counts.set(id, (counts.get(id) ?? 0) + 1)
  }
  return [...counts].map(([id, listings]) => ({ id, listings })).sort((a, b) => b.listings - a.listings)
}

/**
 * Directory rows: the agency's name leads, the person's name follows. Someone
 * whose profile cannot be read, or who has no name at all, is left out.
 */
export function joinAgents(tally, profiles) {
  const byId = new Map((profiles ?? []).map((p) => [p.id, p]))
  return tally.flatMap(({ id, listings }) => {
    const profile = byId.get(id)
    const person = profile?.full_name?.trim() || null
    const agency = profile?.agency_name?.trim() || null
    const title = agency || person
    if (!title) return []
    return [{ id, title, subtitle: agency && person && agency !== person ? person : null, avatar: profile.avatar_url ?? null, listings }]
  })
}

/**
 * Directory entries from agent_directory() rows (every agent and agency
 * account, also those with no live listing): the office name as the title
 * with the person under it, or the person alone. Rows with neither are
 * dropped (the function already leaves them out).
 */
export function directoryEntries(rows) {
  return (rows ?? []).flatMap((r) => {
    const person = r?.full_name?.trim() || null
    const agency = r?.agency_name?.trim() || null
    const title = agency || person
    if (!r?.id || !title) return []
    return [{ id: r.id, title, subtitle: agency && person && agency !== person ? person : null, avatar: r.avatar_url ?? null, listings: Number(r.listings) || 0 }]
  })
}

/** Case- and accent-insensitive: "korce" finds "Korçë". */
const fold = (s) =>
  String(s ?? '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()

export function filterAgents(agents, query) {
  const q = fold(query).trim()
  if (!q) return agents
  return agents.filter((a) => fold(a.title).includes(q) || fold(a.subtitle).includes(q))
}

/** Up to two initials, whole characters only, for a missing photo. */
export function initialsOf(name) {
  return String(name ?? '')
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => Array.from(word)[0].toUpperCase())
    .join('')
}
