// What the search map shows first, and where each home's marker goes. Pure,
// shared by the website's two maps (OpenStreetMap and Google), tested by
// `npm test` (tests/mapView.test.mjs). Bug-fix pass 2026-12-03, item 4.

/** Albania's mainland, south-west and north-east corners: the view with no results. */
export const ALBANIA_BOUNDS = Object.freeze([[39.64, 19.26], [42.66, 21.06]])

/** How far in a fitted view may go: one home shows its street, not a single roof. */
export const FIT_MAX_ZOOM = 14

/**
 * The first view for a set of homes: the box around them, or one point for a
 * single home, or all of Albania when there are none. Never a fixed centre
 * and zoom, which on a narrow map showed Serbia and Kosovo instead.
 */
export function initialView(homes) {
  const pts = (homes ?? []).filter((h) => Number.isFinite(h?.latitude) && Number.isFinite(h?.longitude))
  if (pts.length === 0) return { kind: 'bounds', bounds: ALBANIA_BOUNDS }
  if (pts.length === 1) return { kind: 'point', center: [pts[0].latitude, pts[0].longitude], zoom: FIT_MAX_ZOOM }
  const lats = pts.map((p) => p.latitude)
  const lngs = pts.map((p) => p.longitude)
  return { kind: 'bounds', bounds: [[Math.min(...lats), Math.min(...lngs)], [Math.max(...lats), Math.max(...lngs)]] }
}

// About 12 m: enough for two markers to sit side by side at street zoom.
const SPREAD = 0.00012

/**
 * Homes at exactly the same position (one building, several flats) are set
 * around a small circle so every marker can be seen and clicked. The first
 * keeps its real position; the list beside the map is unchanged.
 */
export function spreadOverlapping(homes) {
  const seen = new Map()
  return (homes ?? []).map((h) => {
    const key = `${h.latitude},${h.longitude}`
    const n = seen.get(key) ?? 0
    seen.set(key, n + 1)
    if (n === 0) return { ...h, markerLat: h.latitude, markerLng: h.longitude }
    const angle = (n - 1) * (Math.PI / 3)
    const ring = 1 + Math.floor((n - 1) / 6)
    return {
      ...h,
      markerLat: h.latitude + Math.sin(angle) * SPREAD * ring,
      markerLng: h.longitude + Math.cos(angle) * SPREAD * ring,
    }
  })
}
