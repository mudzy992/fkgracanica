import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const source = readFileSync(new URL('../components/member/MemberPortalClient.tsx', import.meta.url), 'utf8');

test('member account contact link is distinguishable without hover or color alone', () => {
  const tag = source.match(/<Link href="\/kontakt" className="([^"]+)"/);
  assert.ok(tag, 'member account contact link must exist');
  assert.ok(tag[1].split(/\s+/).includes('underline'), 'link must be underlined without hover');
});
