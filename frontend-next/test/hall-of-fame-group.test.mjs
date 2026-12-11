import test from 'node:test';
import assert from 'node:assert/strict';
import { groupHallByYear } from '../lib/hall-of-fame.ts';
test('Hall of Fame groups by first year descending with alphabetically sorted names', () => {
  const entries = [{ id: 'z', name: 'Zlatan', years: '1984–1999' }, { id: 'a', name: 'Amir', years: '1984–1990' }, { id: 'b', name: 'Boris', years: '2001–2005' }, { id: 'n', name: 'Nepoznato' }];
  const groups = groupHallByYear(entries);
  assert.deepEqual(groups.map(g => g.year), ['2001', '1984', '']);
  assert.deepEqual(groups[1].entries.map(e => e.name), ['Amir', 'Zlatan']);
  assert.deepEqual(groupHallByYear([]), []);
});
