import { test } from 'node:test';
import assert from 'node:assert/strict';
import { LEGAL, legalFor } from '../src/features/legal/content/index.js';

// Owner decision F: every language carries the same documents, the same date
// and the same structure as the English (itself the translation of the
// Albanian), so a translation can never silently miss a section or a list item.
const shape = (doc) => ({
  intro: doc.intro.length,
  sections: doc.sections.map((s) => [!!s.contact, s.p?.length ?? 0, s.ul?.length ?? 0, s.p2?.length ?? 0]),
});

test('all 8 languages have privacy, terms and cookies shaped exactly like the English, with the same date', () => {
  const en = LEGAL.en;
  for (const [lang, texts] of Object.entries(LEGAL)) {
    assert.equal(texts.UPDATED, LEGAL.sq.UPDATED, `${lang}: date`);
    if (lang === 'sq') continue;
    for (const doc of ['privacy', 'terms', 'cookies']) {
      assert.deepEqual(shape(texts[doc]), shape(en[doc]), `${lang}.${doc}`);
    }
    assert.ok(texts.contact.withEmail && texts.contact.withoutEmail, `${lang}: contact`);
  }
});

test('legalFor picks the language, falls back to Albanian', () => {
  assert.equal(legalFor('de-AT'), LEGAL.de);
  assert.equal(legalFor('xx'), LEGAL.sq);
  assert.equal(legalFor(null), LEGAL.sq);
});
