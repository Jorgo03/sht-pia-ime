import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mortgageEstimate } from '../src/features/properties/lib/mortgage.js';
import { BEACHES, beachForSlug } from '../src/features/properties/lib/discovery.js';
import { CITIES } from '../src/features/properties/data/locations.js';

const near = (a, b) => assert.ok(Math.abs(a - b) < 0.01, `${a} != ${b}`);

test('a textbook loan: 100 000 at 6% over 30 years is 599.55 a month', () => {
  const e = mortgageEstimate({ price: 125000, downPercent: 20, ratePercent: 6, years: 30 });
  near(e.loan, 100000);
  near(e.downPayment, 25000);
  near(e.monthly, 599.55);
  assert.equal(e.months, 360);
  near(e.interest, e.total - 100000);
});

test('zero interest is the loan split evenly', () => {
  near(mortgageEstimate({ price: 120000, downPercent: 0, ratePercent: 0, years: 10 }).monthly, 1000);
});

test('inputs that cannot be a loan give null, not NaN', () => {
  for (const bad of [
    { price: 0, downPercent: 20, ratePercent: 5, years: 20 },
    { price: 100000, downPercent: 100, ratePercent: 5, years: 20 },
    { price: 100000, downPercent: -1, ratePercent: 5, years: 20 },
    { price: 100000, downPercent: 20, ratePercent: 5, years: 0 },
    { price: 100000, downPercent: 20, ratePercent: 5, years: 41 },
    { price: 100000, downPercent: 20, ratePercent: -2, years: 20 },
    { price: 'abc', downPercent: 20, ratePercent: 5, years: 20 },
    { price: 100000, downPercent: '', ratePercent: 5, years: 20 },
  ]) assert.equal(mortgageEstimate(bad), null, JSON.stringify(bad));
});

test('every beach names a real town and one of its zones, with a unique slug', () => {
  const slugs = new Set();
  for (const b of BEACHES) {
    const city = CITIES.find((c) => c.city === b.city);
    assert.ok(city, `${b.name}: no town ${b.city}`);
    assert.ok((city.zones ?? []).some((z) => (z.name ?? z) === b.zone), `${b.name}: ${b.city} has no zone ${b.zone}`);
    assert.ok(!slugs.has(b.slug), `duplicate slug ${b.slug}`);
    slugs.add(b.slug);
    assert.equal(beachForSlug(b.slug), b);
  }
  assert.equal(beachForSlug('nowhere'), null);
});
