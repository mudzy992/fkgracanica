import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const source = readFileSync(new URL('../components/admin/AdminLayout.tsx', import.meta.url), 'utf8');

test('admin header logout has an accessible name even when its text is hidden on mobile', () => {
  const header = source.match(/<header className="sticky top-0[\s\S]*?<\/header>/)?.[0];
  assert.ok(header, 'admin header must exist');
  const button = header.match(/<Button\b[^>]*onClick=\{\(\) => void handleLogout\(\)\}[^>]*>/)?.[0];
  assert.ok(button, 'admin logout button must exist');
  assert.match(button, /aria-label="Odjava"/, 'mobile icon-only logout needs an accessible name');
});
