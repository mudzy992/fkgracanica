import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

test('league and home widget target the backend public standings contract', () => {
  for (const file of ['../app/liga/page.tsx', '../components/public/CmsPageSections.tsx']) {
    const source = readFileSync(new URL(file, import.meta.url), 'utf8');
    assert.match(source, /statistics\/standings\?seasonId=/, file);
    assert.doesNotMatch(source, /[`']\/?standings\?seasonId=/, file);
  }
});

test('nullable player and club lookup endpoints permit empty success responses', () => {
  const player = readFileSync(new URL('../app/igrac/[id]/page.tsx', import.meta.url), 'utf8');
  const club = readFileSync(new URL('../app/klub/[slug]/page.tsx', import.meta.url), 'utf8');
  assert.match(player, /allowEmptyBody: endpoint === '\/players\/:id'/);
  assert.match(club, /allowEmptyBody: true/);
});
