import { Property } from '@/data/types';

export interface MapRegion {
  latitude: number;
  longitude: number;
  latitudeDelta: number;
  longitudeDelta: number;
}

export interface Cluster {
  /** Stable across renders for a given cell, so markers don't remount on pan. */
  id: string;
  latitude: number;
  longitude: number;
  properties: Property[];
}

/** Cells across the visible region. Higher = looser clustering. */
const GRID_COLUMNS = 6;

/**
 * At or below this span (about 450 m) every home gets its own pin. Tapping a
 * cluster zooms to at most 0.002, where a 37 m grid cell still held homes in
 * one building, so a cluster of them never split and never opened.
 */
export const STREET_LEVEL_DELTA = 0.004;

/**
 * Grid clustering, deliberately dependency-free.
 *
 * Cell size is derived from the visible region rather than fixed in degrees,
 * so a cell stays roughly the same size on screen at every zoom level: zoom in
 * and clusters break apart naturally, zoom out and they merge. Good enough and
 * O(n) for the MAP_MARKER_LIMIT cap of 200 markers — a quadtree would be
 * premature here.
 */
export function clusterProperties(
  properties: Property[],
  region: MapRegion | null,
): Cluster[] {
  const placeable = properties.filter(
    (p) => p.latitude != null && p.longitude != null,
  );

  // Without a region (first frame), at a degenerate zoom or at street level,
  // show every pin individually rather than collapsing them into a cluster.
  if (
    !region ||
    region.latitudeDelta <= 0 ||
    region.longitudeDelta <= 0 ||
    region.latitudeDelta <= STREET_LEVEL_DELTA
  ) {
    return placeable.map((p) => ({
      id: p.id,
      latitude: p.latitude as number,
      longitude: p.longitude as number,
      properties: [p],
    }));
  }

  const cellLat = region.latitudeDelta / GRID_COLUMNS;
  const cellLng = region.longitudeDelta / GRID_COLUMNS;

  const cells = new Map<string, Property[]>();
  for (const p of placeable) {
    const row = Math.floor((p.latitude as number) / cellLat);
    const col = Math.floor((p.longitude as number) / cellLng);
    const key = `${row}:${col}`;
    const bucket = cells.get(key);
    if (bucket) bucket.push(p);
    else cells.set(key, [p]);
  }

  return Array.from(cells.entries()).map(([key, group]) => {
    // Anchor a cluster at its members' centroid so the bubble sits over the
    // listings it represents, not at an arbitrary cell corner.
    const latitude =
      group.reduce((sum, p) => sum + (p.latitude as number), 0) / group.length;
    const longitude =
      group.reduce((sum, p) => sum + (p.longitude as number), 0) / group.length;

    return {
      id: group.length === 1 ? group[0].id : `cluster:${key}`,
      latitude,
      longitude,
      properties: group,
    };
  });
}

/** Same per-type palette as web's MapMarker.jsx MARKER_COLORS, so a bubble's
 *  color means the same thing on both apps. */
export const MARKER_COLORS: Record<string, string> = {
  sale: '#FF7A40',
  rent: '#3B82F6',
  daily_rent: '#3B82F6',
  commercial: '#22C55E',
  land: '#EAB308',
};

export function markerColorFor(listingType: string | null | undefined): string {
  return MARKER_COLORS[listingType ?? ''] ?? MARKER_COLORS.sale;
}

/**
 * Compact price for a map bubble, in the listing's own currency:
 * 200000 -> "€200K", 1250000 -> "€1.3M", 15000000 ALL -> "ALL 15M".
 * Same rule as web's formatCompactPrice (src/lib/format.js). Every bubble
 * used to say €, so a lek price read about 100 times too high.
 */
export function formatBubblePrice(price: number, currency: string | null = 'EUR'): string {
  const code = (currency || 'EUR').toUpperCase();
  const tag = (amount: string) => (code === 'EUR' ? `€${amount}` : code === 'USD' ? `$${amount}` : `${code} ${amount}`);
  // Rounded before choosing the unit, so 999,600 is "1M", not "1000K".
  const thousands = Math.round(price / 1_000);
  if (thousands >= 1_000) {
    const millions = Math.round(price / 100_000) / 10;
    // Drop the decimal on round values: 2.0M reads worse than 2M.
    return tag(`${millions % 1 === 0 ? millions : millions.toFixed(1)}M`);
  }
  if (price >= 1_000) return tag(`${thousands}K`);
  return tag(String(price));
}
