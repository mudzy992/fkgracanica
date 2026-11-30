import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';
import { ALL_PERMISSION_KEYS } from '../../backend/src/common/constants/permissions.ts';
import { ADMIN_NAV_GROUPS, NEXT_ADMIN_ROUTES } from '../components/admin/admin-nav.ts';
import { ADMIN_ROUTE_RULES, getAdminRouteRule } from '../lib/admin-route-permissions.ts';
import {
  ADMIN_ACTION_PERMISSIONS,
  buildCommandPaletteItems,
  canPerformAdminAction,
  evaluateAdminAccess,
  extractHttpStatusFromError,
  filterCommandPaletteItems,
  filterNavGroupsForPermissions,
  hasAnyStaffPermission,
  resolveAdminRoleProfile,
  shouldRevalidateSessionOnStatus,
} from '../lib/rbac.ts';

const nextRoot = resolve(fileURLToPath(new URL('..', import.meta.url)));
const repoRoot = resolve(nextRoot, '..');

// Load the ground-truth backend ROLE_PERMISSIONS & ROLES without modifying backend/.
function loadBackendRbacSeed() {
  const src = readFileSync(
    resolve(repoRoot, 'backend/src/rbac/rbac-seed.constants.ts'),
    'utf8',
  )
    .replace(/import\s+\{[^}]+\}\s+from\s+['"][^'"]+['"];?/g, '')
    .replace(/export\s+const\s+/g, 'const ')
    .replace(/:\s*Record<[^>]+>/g, '')
    .replace(/\s+as\s+const/g, '');
  const sandbox = { ALL_PERMISSION_KEYS, result: null };
  vm.runInNewContext(`${src}\nresult = { ROLES, ROLE_PERMISSIONS };`, sandbox);
  return sandbox.result;
}

const { ROLES, ROLE_PERMISSIONS } = loadBackendRbacSeed();
const VALID_BACKEND_PERMISSIONS = new Set(ALL_PERMISSION_KEYS);

test('F4-0: every permission referenced in Next nav, route rules, and actions exists verbatim in backend PERMISSIONS (zero invented permissions)', () => {
  assert.equal(ROLES.length, 6);
  assert.equal(ALL_PERMISSION_KEYS.length, 41);

  for (const group of ADMIN_NAV_GROUPS) {
    for (const item of group.items) {
      for (const perm of item.perms) {
        assert.ok(
          VALID_BACKEND_PERMISSIONS.has(perm),
          `Nav item ${item.to} references unknown backend permission: ${perm}`,
        );
      }
    }
  }

  for (const rule of ADMIN_ROUTE_RULES) {
    for (const perm of rule.permissions) {
      assert.ok(
        VALID_BACKEND_PERMISSIONS.has(perm),
        `Route rule ${rule.path} references unknown backend permission: ${perm}`,
      );
    }
  }

  for (const [action, perms] of Object.entries(ADMIN_ACTION_PERMISSIONS)) {
    assert.ok(perms.length > 0, `Action ${action} must require at least one backend permission`);
    for (const perm of perms) {
      assert.ok(
        VALID_BACKEND_PERMISSIONS.has(perm),
        `Action ${action} references unknown backend permission: ${perm}`,
      );
    }
  }
});

test('F4-0: fail-closed RBAC denies unauthenticated, auth-error, member-only (Član), unmapped, and unauthorized routes', () => {
  // 1. No session -> unauthenticated redirect
  const unauth = evaluateAdminAccess({
    user: null,
    authError: null,
    isLoading: false,
    pathname: '/admin/postavke',
    rule: getAdminRouteRule('/admin/postavke'),
    premiumEnabled: false,
  });
  assert.equal(unauth.status, 'unauthenticated');
  assert.equal(unauth.redirectTo, '/prijava?next=%2Fadmin%2Fpostavke');

  // 2. Backend /auth/me 500 or network failure -> FAIL-CLOSED error (never allowed!)
  const errState = evaluateAdminAccess({
    user: null,
    authError: 'HTTP 503',
    isLoading: false,
    pathname: '/admin',
    rule: getAdminRouteRule('/admin'),
    premiumEnabled: false,
  });
  assert.equal(errState.status, 'error');

  // 3. Član (0 permissions) -> denied on ALL /admin/* routes including /admin, /admin/profil, /admin/notifications
  const memberUser = { id: 'u-member', email: 'clan@fk.ba', permissions: ROLE_PERMISSIONS['Član'] };
  assert.equal(hasAnyStaffPermission(memberUser.permissions), false);
  assert.equal(resolveAdminRoleProfile(memberUser.permissions), 'Član');

  for (const path of ['/admin', '/admin/profil', '/admin/notifications', '/admin/vijesti', '/admin/postavke']) {
    const res = evaluateAdminAccess({
      user: memberUser,
      authError: null,
      isLoading: false,
      pathname: path,
      rule: getAdminRouteRule(path),
      premiumEnabled: false,
    });
    assert.equal(res.status, 'member-denied', `Član must be denied on ${path}`);
    assert.equal(res.redirectTo, '/moj-racun');
  }

  // 4. Unknown / unmapped /admin/* route -> FAIL-CLOSED even for Administrator!
  const adminUser = { id: 'u-admin', email: 'admin@fk.ba', permissions: ROLE_PERMISSIONS.Administrator };
  const unmapped = evaluateAdminAccess({
    user: adminUser,
    authError: null,
    isLoading: false,
    pathname: '/admin/unknown-secret-route',
    rule: getAdminRouteRule('/admin/unknown-secret-route'),
    premiumEnabled: false,
  });
  assert.equal(unmapped.status, 'forbidden');
  assert.equal(unmapped.reason, 'unmapped');

  // 5. Feature-flagged /admin/shop denied when premiumEnabled=false
  const shopBlocked = evaluateAdminAccess({
    user: adminUser,
    authError: null,
    isLoading: false,
    pathname: '/admin/shop',
    rule: getAdminRouteRule('/admin/shop'),
    premiumEnabled: false,
  });
  assert.equal(shopBlocked.status, 'forbidden');
  assert.equal(shopBlocked.reason, 'feature-disabled');
});

test('F4-0: exhaustive 6 roles × 41 permissions × all admin routes & actions matches backend PermissionsGuard', () => {
  const expectedProfiles = {
    Administrator: 'Administrator',
    Moderator: 'Moderator',
    Writer: 'Writer',
    Komentator: 'Komentator',
    Redar: 'Redar',
    'Član': 'Član',
  };

  for (const [roleName, perms] of Object.entries(ROLE_PERMISSIONS)) {
    assert.equal(resolveAdminRoleProfile(perms), expectedProfiles[roleName]);
    const user = { id: `user-${roleName}`, email: `${roleName}@fk.ba`, permissions: perms };

    // Check every visible nav item & command palette item:
    // UI MUST NEVER expose a destination whose route rule rejects the role's backend permissions.
    const visibleGroups = filterNavGroupsForPermissions(ADMIN_NAV_GROUPS, perms, {
      premiumEnabled: false,
      allowedRoutes: NEXT_ADMIN_ROUTES,
    });
    const visibleItems = visibleGroups.flatMap((g) => g.items);
    const paletteItems = buildCommandPaletteItems(ADMIN_NAV_GROUPS, perms, {
      premiumEnabled: false,
      allowedRoutes: NEXT_ADMIN_ROUTES,
    });

    if (roleName === 'Član') {
      assert.equal(visibleItems.length, 0, 'Član must see 0 admin nav items');
      assert.equal(paletteItems.length, 0, 'Član must see 0 command palette items');
    } else {
      assert.ok(visibleItems.length > 0, `${roleName} must see at least 1 admin nav item`);
      assert.equal(paletteItems.length, visibleItems.length);
    }

    for (const item of visibleItems) {
      if (item.external) continue;
      assert.ok(NEXT_ADMIN_ROUTES.has(item.to), `Visible nav item ${item.to} must exist in NEXT_ADMIN_ROUTES`);
      const rule = getAdminRouteRule(item.to);
      assert.ok(rule, `Visible nav item ${item.to} must have route rule`);
      const decision = evaluateAdminAccess({
        user,
        authError: null,
        isLoading: false,
        pathname: item.to,
        rule,
        premiumEnabled: false,
      });
      assert.equal(
        decision.status,
        'allowed',
        `Nav exposed ${item.to} to ${roleName}, but route guard rejected it (${decision.status})`,
      );
      if (rule.permissions.length > 0) {
        assert.ok(
          rule.permissions.some((p) => perms.includes(p)),
          `Backend mismatch: ${roleName} saw ${item.to} without any of [${rule.permissions.join(', ')}]`,
        );
      }
    }

    // Check EVERY single route rule against this role's backend permissions
    for (const rule of ADMIN_ROUTE_RULES) {
      const decision = evaluateAdminAccess({
        user,
        authError: null,
        isLoading: false,
        pathname: rule.path,
        rule,
        premiumEnabled: false,
      });

      if (roleName === 'Član') {
        assert.equal(decision.status, 'member-denied');
        continue;
      }
      if (rule.featureFlag === 'premium') {
        assert.equal(decision.status, 'forbidden');
        continue;
      }

      const backendAllows =
        rule.permissions.length === 0
          ? hasAnyStaffPermission(perms)
          : rule.permissions.some((p) => perms.includes(p));

      assert.equal(
        decision.status === 'allowed',
        backendAllows,
        `Route guard mismatch for ${roleName} on ${rule.path}: UI=${decision.status} vs backend=${backendAllows}`,
      );
    }

    // Check EVERY sensitive action capability against backend permissions
    for (const [action, requiredAny] of Object.entries(ADMIN_ACTION_PERMISSIONS)) {
      const uiShows = canPerformAdminAction(perms, action);
      const backendAllows = requiredAny.some((p) => perms.includes(p));
      assert.equal(
        uiShows,
        backendAllows,
        `Action mismatch for ${roleName} on ${action}: UI=${uiShows} vs backend=${backendAllows}`,
      );
    }
  }

  // Spot-check critical role boundaries from 04-ROLE-PERMISSION-MATRIX.md:
  assert.equal(canPerformAdminAction(ROLE_PERMISSIONS.Moderator, 'newsletter.send'), true);
  assert.equal(canPerformAdminAction(ROLE_PERMISSIONS.Moderator, 'settings.read'), false);
  assert.equal(canPerformAdminAction(ROLE_PERMISSIONS.Moderator, 'emailLog.read'), false);

  assert.equal(canPerformAdminAction(ROLE_PERMISSIONS.Writer, 'news.write'), true);
  assert.equal(canPerformAdminAction(ROLE_PERMISSIONS.Writer, 'news.submit'), true);
  assert.equal(canPerformAdminAction(ROLE_PERMISSIONS.Writer, 'news.publish'), false);
  assert.equal(canPerformAdminAction(ROLE_PERMISSIONS.Writer, 'gallery.publish'), false);
  assert.equal(canPerformAdminAction(ROLE_PERMISSIONS.Writer, 'media.upload'), true);
  assert.equal(canPerformAdminAction(ROLE_PERMISSIONS.Writer, 'media.delete'), false);

  assert.equal(canPerformAdminAction(ROLE_PERMISSIONS.Komentator, 'live.console'), true);
  assert.equal(canPerformAdminAction(ROLE_PERMISSIONS.Komentator, 'matches.write'), true);
  assert.equal(canPerformAdminAction(ROLE_PERMISSIONS.Komentator, 'competitions.write'), false);
  assert.equal(canPerformAdminAction(ROLE_PERMISSIONS.Komentator, 'live.approve'), false);

  assert.equal(canPerformAdminAction(ROLE_PERMISSIONS.Redar, 'tickets.scan'), true);
  assert.equal(canPerformAdminAction(ROLE_PERMISSIONS.Redar, 'ticketing.manage'), false);
  assert.equal(canPerformAdminAction(ROLE_PERMISSIONS.Redar, 'news.write'), false);
});

test('F4-0: mid-session permission revocation, 401/403 revalidation, Q3 30s notification polling, and ⌘K palette scope', () => {
  // Mid-session role downgrade: Administrator -> Writer loses /admin/postavke immediately
  const before = evaluateAdminAccess({
    user: { id: 'u1', email: 'staff@fk.ba', permissions: ROLE_PERMISSIONS.Administrator },
    authError: null,
    isLoading: false,
    pathname: '/admin/postavke',
    rule: getAdminRouteRule('/admin/postavke'),
    premiumEnabled: false,
  });
  assert.equal(before.status, 'allowed');

  const downgraded = evaluateAdminAccess({
    user: { id: 'u1', email: 'staff@fk.ba', permissions: ROLE_PERMISSIONS.Writer },
    authError: null,
    isLoading: false,
    pathname: '/admin/postavke',
    rule: getAdminRouteRule('/admin/postavke'),
    premiumEnabled: false,
  });
  assert.equal(downgraded.status, 'forbidden');
  assert.equal(downgraded.reason, 'missing-permission');

  const revoked = evaluateAdminAccess({
    user: { id: 'u1', email: 'staff@fk.ba', permissions: [] },
    authError: null,
    isLoading: false,
    pathname: '/admin/vijesti',
    rule: getAdminRouteRule('/admin/vijesti'),
    premiumEnabled: false,
  });
  assert.equal(revoked.status, 'member-denied');

  assert.equal(shouldRevalidateSessionOnStatus(401), 'logout');
  assert.equal(shouldRevalidateSessionOnStatus(403), 'refresh-me');
  assert.equal(shouldRevalidateSessionOnStatus(200), 'none');
  assert.equal(extractHttpStatusFromError({ status: 401 }), 401);
  assert.equal(extractHttpStatusFromError({ status: 403 }), 403);
  assert.equal(extractHttpStatusFromError(new Error('HTTP 403 Forbidden')), 403);
  assert.equal(extractHttpStatusFromError(new Error('HTTP 401 Unauthorized')), 401);

  // Command palette filtering strictly follows role permissions
  const adminCommands = buildCommandPaletteItems(ADMIN_NAV_GROUPS, ROLE_PERMISSIONS.Administrator, {
    premiumEnabled: false,
    allowedRoutes: NEXT_ADMIN_ROUTES,
  });
  const writerCommands = buildCommandPaletteItems(ADMIN_NAV_GROUPS, ROLE_PERMISSIONS.Writer, {
    premiumEnabled: false,
    allowedRoutes: NEXT_ADMIN_ROUTES,
  });
  assert.ok(filterCommandPaletteItems(adminCommands, 'postavke').length >= 1);
  assert.equal(filterCommandPaletteItems(writerCommands, 'postavke').length, 0);
  assert.ok(filterCommandPaletteItems(writerCommands, 'vijesti').length >= 1);

  // Q3 decision check: NotificationBell polls BFF every 30s without WS ticket or new backend endpoints
  const bellSrc = readFileSync(resolve(nextRoot, 'components/admin/NotificationBell.tsx'), 'utf8');
  assert.match(bellSrc, /NOTIFICATION_POLL_INTERVAL_MS\s*=\s*30_000/);
  assert.match(bellSrc, /\/notifications\?unreadOnly=true&limit=10/);
  assert.doesNotMatch(bellSrc, /ws-ticket|socket\.io/i);
});
