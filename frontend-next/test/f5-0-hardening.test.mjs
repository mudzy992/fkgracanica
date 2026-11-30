import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  isAdminCommandPaletteEnabled,
} from '../lib/feature-flags.ts';
import {
  canPerformAdminAction,
  evaluateAdminAccess,
  filterNavGroupsForPermissions,
  isExclusiveGateScanner,
} from '../lib/rbac.ts';
import { ADMIN_NAV_GROUPS, NEXT_ADMIN_ROUTES } from '../components/admin/admin-nav.ts';
import { getAdminRouteRule } from '../lib/admin-route-permissions.ts';
import { classifyScanOutcome } from '../lib/ticket-scanner-model.ts';
import { AUTH_LOGOUT_STORAGE_KEY, broadcastLogoutAcrossTabs } from '../lib/auth-sync.ts';

const nextRoot = resolve(fileURLToPath(new URL('..', import.meta.url)));
const repoRoot = resolve(nextRoot, '..');

test('F5-0: AdminCommandPalette (Cmd+K) is OFF by default behind feature flag and documented in 09-BACKLOG', () => {
  assert.equal(isAdminCommandPaletteEnabled({}), false);
  assert.equal(isAdminCommandPaletteEnabled({ FEATURE_ADMIN_COMMAND_PALETTE: 'false' }), false);
  assert.equal(isAdminCommandPaletteEnabled({ NEXT_PUBLIC_FEATURE_ADMIN_COMMAND_PALETTE: 'true' }), true);
  assert.equal(isAdminCommandPaletteEnabled({ FEATURE_ADMIN_COMMAND_PALETTE: '1' }), true);

  const layoutSrc = readFileSync(resolve(nextRoot, 'components/admin/AdminLayout.tsx'), 'utf8');
  assert.match(layoutSrc, /isAdminCommandPaletteEnabled/);
  assert.doesNotMatch(
    layoutSrc,
    /import\s+\{\s*AdminCommandPalette\s*\}\s+from\s+['"]\.\/AdminCommandPalette['"]/,
    'AdminCommandPalette must not be statically imported into the active AdminLayout bundle',
  );

  const backlogDoc = readFileSync(resolve(repoRoot, 'docs/migration/09-BACKLOG-OUT-OF-SCOPE.md'), 'utf8');
  assert.match(backlogDoc, /AdminCommandPalette|⌘K/);
});

test('F5-0: UI derives exact nav, route access, and actions from ACTUAL runtime /auth/me permissions (not hardcoded seed roles)', () => {
  // Custom modified role (e.g. edited via RoleEditor): Writer granted news.approve + live.manage, without news.submit
  const customPerms = ['news.manage', 'news.approve', 'live.manage'];
  const customUser = { id: 'u-custom', email: 'custom@fk.ba', permissions: customPerms };

  // Actions strictly reflect runtime permissions
  assert.equal(canPerformAdminAction(customPerms, 'news.write'), true);
  assert.equal(canPerformAdminAction(customPerms, 'news.publish'), true);
  assert.equal(canPerformAdminAction(customPerms, 'news.submit'), false);
  assert.equal(canPerformAdminAction(customPerms, 'live.console'), true);
  assert.equal(canPerformAdminAction(customPerms, 'live.approve'), false);
  assert.equal(canPerformAdminAction(customPerms, 'users.read'), false);
  assert.equal(canPerformAdminAction(customPerms, 'settings.read'), false);
  assert.equal(canPerformAdminAction(customPerms, 'tickets.scan'), false);

  // Navigation items strictly match granted modules
  const nav = filterNavGroupsForPermissions(ADMIN_NAV_GROUPS, customPerms, {
    premiumEnabled: false,
    allowedRoutes: NEXT_ADMIN_ROUTES,
  });
  const navPaths = new Set(nav.flatMap((g) => g.items.map((i) => i.to)));
  assert.equal(navPaths.has('/admin/vijesti'), true);
  assert.equal(navPaths.has('/admin/live'), true);
  assert.equal(navPaths.has('/admin/korisnici'), false);
  assert.equal(navPaths.has('/admin/postavke'), false);
  assert.equal(navPaths.has('/admin/scan'), false);

  // Route guard strictly matches runtime permissions
  assert.equal(
    evaluateAdminAccess({
      user: customUser,
      authError: null,
      isLoading: false,
      pathname: '/admin/vijesti',
      rule: getAdminRouteRule('/admin/vijesti'),
      premiumEnabled: false,
    }).status,
    'allowed',
  );
  assert.equal(
    evaluateAdminAccess({
      user: customUser,
      authError: null,
      isLoading: false,
      pathname: '/admin/live',
      rule: getAdminRouteRule('/admin/live'),
      premiumEnabled: false,
    }).status,
    'allowed',
  );
  assert.equal(
    evaluateAdminAccess({
      user: customUser,
      authError: null,
      isLoading: false,
      pathname: '/admin/postavke',
      rule: getAdminRouteRule('/admin/postavke'),
      premiumEnabled: false,
    }).status,
    'forbidden',
  );

  // Exclusive gate scanner mode applies ONLY when user has strictly admissions.scan (not if RoleEditor added another permission)
  assert.equal(isExclusiveGateScanner(['admissions.scan']), true);
  assert.equal(isExclusiveGateScanner(['admissions.scan', 'news.manage']), false);
  assert.equal(isExclusiveGateScanner(['admissions.scan', 'ticketing.manage']), false);
  assert.equal(isExclusiveGateScanner([]), false);
});

test('F5-0: Redar scanner never fetches extra owner endpoints and never leaks non-gate PII fields', () => {
  const result = classifyScanOutcome({
    ok: true,
    status: 200,
    mode: 'validate',
    payload: {
      kind: 'ticket',
      status: 'USED',
      category: 'Zapad',
      name: 'Haris K.',
      // Hostile/extra PII fields that must NEVER be rendered or echoed
      email: 'haris@example.com',
      phone: '+38761123456',
      address: 'Ulica 12, Gračanica',
      userId: 'user-secret-99',
      passwordHash: '$2b$10$secret',
    },
  });

  assert.equal(result.verdict, 'VALID');
  const serialized = JSON.stringify(result);
  assert.doesNotMatch(serialized, /haris@example\.com|\+38761|Ulica 12|user-secret-99|\$2b\$10/);

  const scannerSrc = readFileSync(
    resolve(nextRoot, 'components/admin/ticketing/QrScannerDesk.tsx'),
    'utf8',
  );
  assert.doesNotMatch(scannerSrc, /\/users|\/membership|\/ticketing\/orders|\/audit/);
  assert.match(scannerSrc, /\/ticketing\/validate/);
  assert.match(scannerSrc, /\/ticketing\/inspect/);
});

test('F5-0: Cross-tab logout writes ONLY a timestamp signal to localStorage (zero tokens or user PII)', () => {
  const writes = new Map();
  const prevWindow = globalThis.window;
  globalThis.window = {
    localStorage: {
      setItem(key, val) {
        writes.set(key, val);
      },
    },
  };

  try {
    broadcastLogoutAcrossTabs();
  } finally {
    if (prevWindow === undefined) delete globalThis.window;
    else globalThis.window = prevWindow;
  }

  assert.deepEqual([...writes.keys()], [AUTH_LOGOUT_STORAGE_KEY]);
  const storedValue = writes.get(AUTH_LOGOUT_STORAGE_KEY);
  assert.match(storedValue, /^\d{13,}$/, 'Logout signal must be a numeric timestamp string only');
  assert.doesNotMatch(storedValue, /eyJ|Bearer|@|password|token/i);
});

test('F5-0: TiptapNewsEditor is dynamically imported (ssr: false) only on news editor fields', () => {
  const fieldsSrc = readFileSync(
    resolve(nextRoot, 'components/admin/news/NewsEditorFields.tsx'),
    'utf8',
  );
  assert.match(fieldsSrc, /import\s+dynamic\s+from\s+['"]next\/dynamic['"]/);
  assert.match(fieldsSrc, /ssr:\s*false/);
  assert.doesNotMatch(
    fieldsSrc,
    /import\s+\{\s*TiptapNewsEditor\s*\}\s+from\s+['"]\.\/TiptapNewsEditor['"]/,
  );
});
