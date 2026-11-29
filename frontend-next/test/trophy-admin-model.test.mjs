import assert from 'node:assert/strict';
import test from 'node:test';
import { EMPTY_TROPHY_FORM, isValidTrophyYear, trophyBodyFromForm, trophyRecordToForm } from '../lib/trophy-admin-model.ts';

test('trophy mapping retains award metadata and converts nullable fields', () => {
  assert.deepEqual(trophyRecordToForm({ id: 't1', name: 'Kup', year: 2024, featured: true }), { ...EMPTY_TROPHY_FORM, name: 'Kup', year: '2024', featured: true });
  assert.deepEqual(trophyBodyFromForm({ name: '  Kup  ', year: '2024', competition: '  Liga  ', description: '', imagePath: '', featured: true }), { name: 'Kup', year: 2024, competition: 'Liga', description: null, imagePath: null, featured: true });
});

test('trophy years obey backend integer bounds', () => {
  assert.equal(isValidTrophyYear('1850'), true);
  assert.equal(isValidTrophyYear('2200'), true);
  assert.equal(isValidTrophyYear('1849'), false);
  assert.equal(isValidTrophyYear('2201'), false);
  assert.equal(isValidTrophyYear('2024.5'), false);
});
