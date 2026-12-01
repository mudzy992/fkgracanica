import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';
import { parseTicketCategories, activeTicketCategories } from '../../backend/src/ticketing/ticket-categories.util.ts';

test('E2E ticket fixtures contain active categories accepted by the real backend parser', () => {
  const seed = readFileSync(new URL('./seed-e2e.mjs', import.meta.url), 'utf8');
  const literal = seed.match(/key: 'ticketing\.categories',[\s\S]*?value: JSON\.stringify\((\[[\s\S]*?\])\),/);
  assert.ok(literal, 'ticket category fixture must be present');
  const seeded = vm.runInNewContext(literal[1]);
  const accepted = activeTicketCategories(parseTicketCategories(JSON.stringify(seeded)));
  assert.equal(accepted.length, seeded.length, 'all seeded categories must survive real backend validation');
  assert.ok(accepted.length > 0, 'checkout needs at least one category');
  assert.ok(accepted.every((item) => item.label && item.price > 0));
});
