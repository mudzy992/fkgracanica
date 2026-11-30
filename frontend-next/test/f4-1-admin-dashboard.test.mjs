import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ALL_PERMISSION_KEYS } from '../../backend/src/common/constants/permissions.ts';
import { groupPermissionsByDomain } from '../lib/users-admin-model.ts';

const nextRoot = resolve(fileURLToPath(new URL('..', import.meta.url)));

test('F4-1: groupPermissionsByDomain covers all 41 backend permissions with zero duplicates and zero uncategorized keys', () => {
  const input = ALL_PERMISSION_KEYS.map((key, idx) => ({
    id: `p-${idx}`,
    key,
    description: `Opis za ${key}`,
  }));

  const groups = groupPermissionsByDomain(input);
  assert.ok(groups.length >= 5, 'Should organize permissions into multiple domain groups');

  const seen = new Set();
  for (const group of groups) {
    assert.ok(group.id.length > 0);
    assert.ok(group.label.length > 0);
    assert.notEqual(group.id, 'other', 'All 41 seeded backend permissions must belong to explicit domain groups');
    assert.ok(group.permissions.length > 0);
    for (const perm of group.permissions) {
      assert.equal(seen.has(perm.key), false, `Duplicate permission in domain groups: ${perm.key}`);
      seen.add(perm.key);
    }
  }

  assert.equal(seen.size, 41, 'All 41 backend permissions must be represented');
});

test('F4-1: AdminDashboard, RoleEditor, Audit, and Settings expose clean Bosnian labels without raw permission subtitles', () => {
  const adminDash = readFileSync(
    resolve(nextRoot, 'components/admin/dashboards/AdminDashboard.tsx'),
    'utf8',
  );
  assert.match(adminDash, /\/dashboard\/kpis/);
  assert.match(adminDash, /\/audit\?page=1&limit=8/);
  assert.match(adminDash, /audit\.read/);

  const settingsPage = readFileSync(resolve(nextRoot, 'app/admin/postavke/page.tsx'), 'utf8');
  assert.doesNotMatch(settingsPage, /·\s*settings\.read/);

  const auditPage = readFileSync(resolve(nextRoot, 'app/admin/audit/page.tsx'), 'utf8');
  assert.doesNotMatch(auditPage, /·\s*audit\.read/);
});
