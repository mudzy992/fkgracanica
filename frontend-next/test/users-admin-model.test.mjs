import assert from 'node:assert/strict';
import test from 'node:test';
import { SYSTEM_ROLE_NAMES, userAdminTabFor, visibleUserAdminTabs } from '../lib/users-admin-model.ts';

test('user and role tabs are independently permission-filtered', () => {
  assert.deepEqual(visibleUserAdminTabs(['users.read']), ['users']);
  assert.deepEqual(visibleUserAdminTabs(['rbac.read']), ['roles']);
  assert.deepEqual(visibleUserAdminTabs(['users.read', 'rbac.read']), ['users', 'roles']);
  assert.deepEqual(visibleUserAdminTabs([]), []);
});

test('requested tab falls back to the first permitted tab, never an unauthorized one', () => {
  assert.equal(userAdminTabFor(['rbac.read'], 'users'), 'roles');
  assert.equal(userAdminTabFor(['users.read'], 'roles'), 'users');
  assert.equal(userAdminTabFor(['users.read', 'rbac.read'], 'roles'), 'roles');
  assert.equal(userAdminTabFor([], 'roles'), null);
});

test('system roles are protected from deletion', () => {
  for (const name of ['Administrator', 'Moderator', 'Writer', 'Komentator', 'Redar', 'Član']) assert.equal(SYSTEM_ROLE_NAMES.has(name), true);
  assert.equal(SYSTEM_ROLE_NAMES.has('Privremeni urednik'), false);
});
