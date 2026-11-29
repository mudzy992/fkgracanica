import test from 'node:test';
import assert from 'node:assert/strict';
import { canActivateMembership, canCancelMembership, canRenewMembership, canSuspendMembership, filterMemberships, membershipName, membershipStatusLabel, validMemberEmail } from '../lib/membership-admin-model.ts';

const statuses = ['PENDING', 'ACTIVE', 'SUSPENDED', 'EXPIRED', 'CANCELLED'];
const rows = statuses.map((status, index) => ({ id: `m-${index}`, status, user: { id: `u-${index}`, email: `member${index}@test.ba`, firstName: index === 0 ? 'Amir' : null, lastName: index === 0 ? 'Test' : null } }));

test('membership admin status actions match the allowed lifecycle transitions', () => {
  assert.deepEqual(statuses.filter(canActivateMembership), ['PENDING', 'SUSPENDED', 'EXPIRED', 'CANCELLED']);
  assert.deepEqual(statuses.filter(canRenewMembership), ['ACTIVE', 'EXPIRED']);
  assert.deepEqual(statuses.filter(canSuspendMembership), ['ACTIVE']);
  assert.deepEqual(statuses.filter(canCancelMembership), ['PENDING', 'ACTIVE', 'SUSPENDED', 'EXPIRED']);
});

test('membership filters, labels, names and email validation are stable', () => {
  assert.deepEqual(filterMemberships(rows, 'ACTIVE').map((row) => row.id), ['m-1']);
  assert.equal(filterMemberships(rows, 'all').length, 5);
  assert.equal(membershipStatusLabel('PENDING'), 'Na čekanju');
  assert.equal(membershipName(rows[0].user), 'Amir Test');
  assert.equal(validMemberEmail('  fan@example.ba '), true);
  assert.equal(validMemberEmail('not-an-email'), false);
});
