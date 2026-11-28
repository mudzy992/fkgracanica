import test from 'node:test';
import assert from 'node:assert/strict';
import { EMPTY_HALL_FORM, EMPTY_MUSEUM_FORM, hallBody, hallToForm, museumBody, museumToForm, validHallForm, validMuseumForm } from '../lib/heritage-admin-model.ts';

test('Hall of Fame round-trips legacy image aliases and normalizes optional fields', () => {
  assert.deepEqual(hallToForm({ id: 'hof-1', name: 'Igrač', role: 'Kapiten', photoPath: '/media/kapiten.jpg' }), {
    name: 'Igrač', role: 'Kapiten', years: '', bio: '', imagePath: '/media/kapiten.jpg',
  });
  assert.deepEqual(hallBody({ ...EMPTY_HALL_FORM, name: '  Igrač ', role: 'Kapiten' }), {
    name: 'Igrač', role: 'Kapiten', years: null, bio: null, imagePath: null,
  });
  assert.equal(validHallForm({ ...EMPTY_HALL_FORM, name: 'Igrač', role: 'Kapiten' }), true);
  assert.equal(validHallForm({ ...EMPTY_HALL_FORM, role: 'Kapiten' }), false);
});

test('museum model validates API bounds and normalizes optional year', () => {
  assert.deepEqual(museumToForm({ id: 'm-1', title: 'Dres', category: 'jersey', year: 1998 }), {
    title: 'Dres', category: 'jersey', year: '1998', description: '', imagePath: '',
  });
  assert.deepEqual(museumBody({ ...EMPTY_MUSEUM_FORM, title: ' Trofej ', year: '2000' }), {
    title: 'Trofej', category: 'artifact', year: 2000, description: null, imagePath: null,
  });
  assert.equal(validMuseumForm({ ...EMPTY_MUSEUM_FORM, title: 'Predmet', year: '1849' }), false);
  assert.equal(validMuseumForm({ ...EMPTY_MUSEUM_FORM, title: 'Predmet', year: '' }), true);
});
