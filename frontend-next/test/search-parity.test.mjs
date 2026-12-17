import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const source=readFileSync(new URL('../app/pretraga/page.tsx',import.meta.url),'utf8');
test('search page wrapper matches Vite SearchPage without forcing viewport height', () => {
  assert.match(source, /<div className="pb-16">/);
  assert.doesNotMatch(source, /<div className="min-h-screen bg-background pb-16 text-text">/);
});
