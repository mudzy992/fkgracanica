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
