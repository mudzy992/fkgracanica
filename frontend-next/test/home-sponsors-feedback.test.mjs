import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read = path => readFileSync(new URL(path, import.meta.url), 'utf8');

test('only gold tier receives enlarged logo height', () => {
  const source = read('../components/public/sponsors/SponsorsTierSection.tsx');
  assert.match(source, /GOLD: \[[^\n]*'h-16 w-full object-contain sm:h-20'/);
  assert.match(source, /SILVER: \[[^\n]*'h-12 w-full object-contain sm:h-14'/);
});
