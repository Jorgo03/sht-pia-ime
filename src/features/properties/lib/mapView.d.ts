export declare const ALBANIA_BOUNDS: readonly [[number, number], [number, number]];
export declare const FIT_MAX_ZOOM: number;

export type InitialView =
  | { kind: 'bounds'; bounds: [[number, number], [number, number]] | readonly [[number, number], [number, number]] }
  | { kind: 'point'; center: [number, number]; zoom: number };

export declare function initialView(
  homes: readonly { latitude?: number | null; longitude?: number | null }[] | null | undefined,
): InitialView;

export declare function spreadOverlapping<T extends { latitude?: number | null; longitude?: number | null }>(
  homes: readonly T[] | null | undefined,
): (T & { markerLat: number; markerLng: number })[];
