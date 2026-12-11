import test from 'node:test';
import assert from 'node:assert/strict';
import { filterMuseumItems } from '../lib/museum-filter.ts';
import { museumCategoryLabel } from '../lib/museum-categories.ts';

test('museum filters combine year and category and can be reset independently', () => {
  const items = [{ id: 1, year: 1984, category: 'photo' }, { id: 2, year: 1984, category: 'jersey' }, { id: 3, year: 2000, category: 'photo' }, { id: 4 }];
  assert.deepEqual(filterMuseumItems(items, 1984, 'photo').map(i => i.id), [1]);
  assert.deepEqual(filterMuseumItems(items, 1984).map(i => i.id), [1, 2]);
  assert.deepEqual(filterMuseumItems(items, undefined, 'photo').map(i => i.id), [1, 3]);
  assert.equal(filterMuseumItems(items).length, 4);
  assert.equal(filterMuseumItems(items, 2000, 'jersey').length, 0);
  assert.equal(museumCategoryLabel('photo'), 'Fotografija');
  assert.equal(museumCategoryLabel('unknown'), 'unknown');
});
