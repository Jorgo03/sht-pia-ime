import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cityInTitle, titleWarnings } from '../src/features/properties/lib/listingChecks.js';

test('a title that names another city than the one picked is flagged (the "Durrës" title in Vlorë)', () => {
  assert.deepEqual(titleWarnings({ title: 'Apartament në Durrës', listingType: 'sale', city: 'Vlorë' }), [{ kind: 'city', says: 'Durrës' }]);
  assert.deepEqual(titleWarnings({ title: 'Apartament në Durrës', listingType: 'sale', city: 'Durrës' }), []);
  assert.equal(cityInTitle('Apartament në Durres, pranë plazhit'), 'Durrës', 'without accents too');
  assert.equal(cityInTitle('Apartament me pamje nga deti'), null);
});

test('"me qira" in a sale listing, or "në shitje" in a rental, is flagged', () => {
  assert.deepEqual(titleWarnings({ title: 'Apartament 1+1 me qira Ali Demi', listingType: 'sale', city: 'Tiranë' }), [{ kind: 'deal', says: 'rent' }]);
  assert.deepEqual(titleWarnings({ title: 'Vilë në shitje', listingType: 'rent', city: 'Tiranë' }), [{ kind: 'deal', says: 'sale' }]);
  assert.deepEqual(titleWarnings({ title: 'Garsoniere me qera', listingType: 'rent', city: 'Tiranë' }), []);
  assert.deepEqual(titleWarnings({ title: 'Flat for rent in the centre', listingType: 'daily_rent', city: null }), []);
});

test('everyday words that are also town names raise no warning', () => {
  assert.deepEqual(titleWarnings({ title: 'Apartment that has a sea view', listingType: 'sale', city: 'Vlorë' }), []);
  assert.deepEqual(titleWarnings({ title: 'Villa près du lac', listingType: 'sale', city: 'Pogradec' }), []);
});

test('"great location" in an English sale title is not read as a rental', () => {
  assert.deepEqual(titleWarnings({ title: 'Apartment in a great location', listingType: 'sale', city: 'Tiranë' }), []);
});
