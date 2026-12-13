import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

test('unverified cancel URL never claims payment was cancelled', async () => {
  for (const file of ['../app/clanstvo/MembershipClient.tsx', '../app/ulaznice/TicketsClient.tsx']) {
    const source = await readFile(new URL(file, import.meta.url), 'utf8');
    const message = source.slice(source.indexOf('{returnInfo.cancelled &&'), source.indexOf('{actionError &&'));
    assert.match(message, /Status uplate nije potvrđen/);
    assert.doesNotMatch(message, /uplata je otkazana|plaćanje je otkazano|payment was cancelled/i);
  }
});
