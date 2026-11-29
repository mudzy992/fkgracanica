import assert from 'node:assert/strict';
import test from 'node:test';
import { parseMonriForm } from '../lib/monri.ts';

const valid = { action: 'https://ipgtest.monri.com/v2/form', fields: { order_number: 't-1', digest: 'abc', amount: '500' } };

test('accepts only the official Monri test/live form endpoints and string fields', () => {
  assert.deepEqual(parseMonriForm(valid), valid);
  assert.equal(parseMonriForm({ ...valid, action: 'https://attacker.invalid/collect' }), null);
  assert.equal(parseMonriForm({ ...valid, action: 'http://ipg.monri.com/v2/form' }), null);
  assert.equal(parseMonriForm({ ...valid, action: 'https://ipg.monri.com/v2/form?next=https://attacker.invalid' }), null);
});

test('rejects malformed, oversized, or non-string form fields', () => {
  assert.equal(parseMonriForm(null), null);
  assert.equal(parseMonriForm({ ...valid, fields: { 'bad key': 'x' } }), null);
  assert.equal(parseMonriForm({ ...valid, fields: { amount: 500 } }), null);
  assert.equal(parseMonriForm({ ...valid, fields: { amount: 'x'.repeat(10_001) } }), null);
});
