import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const live = readFileSync(new URL('../app/admin/live/page.tsx', import.meta.url), 'utf8');
const layout = readFileSync(new URL('../components/admin/AdminLayout.tsx', import.meta.url), 'utf8');

test('live centre uses the admin layout main landmark rather than nesting a second main', () => {
  assert.match(layout, /<main[^>]*data-admin-role-profile=/);
  assert.doesNotMatch(live, /<\/?main\b/, 'nested main landmark is invalid');
  assert.match(live, /<h1[^>]*>Live centar<\/h1>/);
});
