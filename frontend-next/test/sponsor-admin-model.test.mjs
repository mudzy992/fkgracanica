import assert from 'node:assert/strict';
import test from 'node:test';
import { EMPTY_SPONSOR_FORM, moveSponsor, sponsorBodyFromForm, sponsorRecordToForm } from '../lib/sponsor-admin-model.ts';

test('sponsor mapping preserves tier and normalizes optional media/link fields', () => {
  assert.deepEqual(sponsorRecordToForm({ id: 's1', name: 'FK', tier: 'GOLD', sortOrder: 1, url: null, logoPath: null }), { ...EMPTY_SPONSOR_FORM, name: 'FK', tier: 'GOLD' });
  assert.deepEqual(sponsorBodyFromForm({ name: '  FK  ', tier: 'PARTNER', url: '  ', logoPath: ' originals/a.png ' }), { name: 'FK', tier: 'PARTNER', url: null, logoPath: 'originals/a.png' });
});

test('sponsor ordering swaps adjacent entries and guards boundaries', () => {
  assert.deepEqual(moveSponsor(['a', 'b', 'c'], 0, 1), ['b', 'a', 'c']);
  assert.deepEqual(moveSponsor(['a', 'b'], 0, -1), ['a', 'b']);
});
