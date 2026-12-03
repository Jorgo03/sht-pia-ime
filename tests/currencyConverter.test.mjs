import { test } from 'node:test';
import assert from 'node:assert/strict';
import { convertAmount, ratesAsOf, ratesMap } from '../lib/currency.js';

const rates = ratesMap([
  { currency: 'ALL', per_eur: 98.5 },
  { currency: 'USD', per_eur: 1.08 },
  { currency: 'GBP', per_eur: 0.85 },
]);

test('the converter goes through EUR between any two currencies', () => {
  assert.equal(convertAmount(100, 'EUR', 'ALL', rates), 9850);
  assert.ok(Math.abs(convertAmount(9850, 'ALL', 'USD', rates) - 108) < 1e-9);
  assert.ok(Math.abs(convertAmount(convertAmount(250, 'GBP', 'ALL', rates), 'ALL', 'GBP', rates) - 250) < 1e-9, 'swapping back gives the amount back');
});

test('no rate, no number: the converter shows a message instead of a wrong amount', () => {
  assert.equal(convertAmount(100, 'EUR', 'USD', {}), null);
  assert.equal(convertAmount('', 'EUR', 'ALL', rates), 0);
});

test('ratesAsOf names the newest update and its source', () => {
  assert.deepEqual(
    ratesAsOf([
      { currency: 'ALL', updated_at: '2026-12-01T06:15:00Z', source: 'ECB' },
      { currency: 'USD', updated_at: '2026-11-30T06:15:00Z', source: 'old' },
    ]),
    { at: '2026-12-01T06:15:00Z', source: 'ECB' },
  );
  assert.equal(ratesAsOf([]), null);
  assert.equal(ratesAsOf([{ updated_at: 'not a date' }]), null);
});

test('a euro, dollar or pound price is also shown in lek; a lek price in euro', async () => {
  const { secondCurrency } = await import('../lib/currency.js');
  assert.equal(secondCurrency('EUR'), 'ALL');
  assert.equal(secondCurrency('usd'), 'ALL');
  assert.equal(secondCurrency(null), 'ALL');
  assert.equal(secondCurrency('ALL'), 'EUR');
});

test('filters in the display currency go back to euros for the query (decision D)', async () => {
  const { filterCurrency, fromEur, toEur } = await import('../lib/currency.js');
  assert.equal(filterCurrency('USD', rates), 'USD');
  assert.equal(filterCurrency('USD', {}), 'EUR', 'no rate yet: euros');
  assert.equal(filterCurrency(null, rates), 'EUR', 'as listed: euros');
  assert.equal(fromEur(100000, 'ALL', rates), 9850000);
  assert.equal(toEur(9850000, 'ALL', rates), 100000);
  assert.equal(toEur(108000, 'USD', rates), 100000);
  assert.equal(fromEur(100000, null, rates), 100000);
  assert.equal(toEur('', 'USD', rates), null);
  assert.equal(fromEur(null, 'USD', rates), null);
});
