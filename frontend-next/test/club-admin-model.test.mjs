import test from 'node:test';
import assert from 'node:assert/strict';
import { clubBodyFromForm, clubRecordToForm, EMPTY_CLUB_FORM, EMPTY_PLAYER_FORM, isValidFormation, isValidShirtNumber, playerBodyFromForm } from '../lib/club-admin-model.ts';

test('club form maps nullable backend fields and trims values', () => {
  assert.deepEqual(clubRecordToForm({ id: 'c1', name: ' FK Gračanica ', logoPath: '/crest.png', isOwnClub: true }), {
    name: ' FK Gračanica ', shortName: '', city: '', description: '', crestPath: '/crest.png', isOwnClub: true,
  });
  assert.deepEqual(clubBodyFromForm({ ...EMPTY_CLUB_FORM, name: ' FK Gračanica ', city: ' Visoko ' }), {
    name: 'FK Gračanica', shortName: null, city: 'Visoko', description: null, crestPath: null, isOwnClub: false,
  });
});

test('player body preserves API field names and nullable optional values', () => {
  assert.deepEqual(playerBodyFromForm({ ...EMPTY_PLAYER_FORM, firstName: '  Amar ', lastName: 'H.', number: '9' }, 'club-1'), {
    firstName: 'Amar', lastName: 'H.', clubId: 'club-1', position: 'MID', number: 9, photoPath: null, bio: null, isActive: true,
  });
});

test('formation and shirt number validation respect backend constraints', () => {
  assert.equal(isValidFormation('4', '3', '3'), true);
  assert.equal(isValidFormation('4', '4', '3'), false);
  assert.equal(isValidFormation('4.5', '3', '2.5'), false);
  assert.equal(isValidShirtNumber(''), true);
  assert.equal(isValidShirtNumber('99'), true);
  assert.equal(isValidShirtNumber('0'), false);
  assert.equal(isValidShirtNumber('100'), false);
});
