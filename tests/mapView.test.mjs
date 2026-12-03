import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ALBANIA_BOUNDS, initialView, spreadOverlapping } from '../src/features/properties/lib/mapView.js';

test('no homes: the first view is Albania, not a fixed centre that shows Serbia', () => {
  assert.deepEqual(initialView([]), { kind: 'bounds', bounds: ALBANIA_BOUNDS });
  assert.deepEqual(initialView([{ latitude: null, longitude: 19 }]), { kind: 'bounds', bounds: ALBANIA_BOUNDS });
});

test('one home: its point at street zoom; several: the box around them', () => {
  assert.deepEqual(initialView([{ latitude: 41.3, longitude: 19.8 }]), { kind: 'point', center: [41.3, 19.8], zoom: 14 });
  assert.deepEqual(initialView([{ latitude: 41.3, longitude: 19.8 }, { latitude: 40.1, longitude: 20.2 }]), {
    kind: 'bounds',
    bounds: [[40.1, 19.8], [41.3, 20.2]],
  });
});

test('homes at the same spot get their own marker positions; the first keeps its own', () => {
  const out = spreadOverlapping([
    { id: 'a', latitude: 41.3, longitude: 19.8 },
    { id: 'b', latitude: 41.3, longitude: 19.8 },
    { id: 'c', latitude: 41.3, longitude: 19.8 },
    { id: 'd', latitude: 40, longitude: 20 },
  ]);
  assert.equal(out[0].markerLat, 41.3);
  assert.equal(out[3].markerLat, 40);
  const keys = new Set(out.slice(0, 3).map((h) => `${h.markerLat.toFixed(6)},${h.markerLng.toFixed(6)}`));
  assert.equal(keys.size, 3);
  for (const h of out) assert.ok(Math.abs(h.markerLat - h.latitude) < 0.001 && Math.abs(h.markerLng - h.longitude) < 0.001);
});
