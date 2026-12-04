import { expect, test } from '@playwright/test';
import { attachConsoleErrorGuard, loginAs, E2E_BACKEND_URL, E2E_PASSWORD, ROLE_USERS, type E2eRoleKey } from './helpers/e2e-env';

// Diagnostic comparison uses the isolated backend directly. Never log token,
// login response body, credentials, or the contents of private settings.
async function backendSettingsDenial(role: E2eRoleKey) {
  const start = performance.now();
  const login = await fetch(`${E2E_BACKEND_URL}/api/v1/auth/login`, {
    method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ email: ROLE_USERS[role].email, password: E2E_PASSWORD }),
    signal: AbortSignal.timeout(10_000),
  });
  const loginMs = Math.round(performance.now() - start);
  expect(login.ok, `direct backend login for ${role}`).toBe(true);
  const session = await login.json() as { accessToken: string };
  const checkStart = performance.now();
  const denied = await fetch(`${E2E_BACKEND_URL}/api/v1/settings/private`, {
    headers: { authorization: `Bearer ${session.accessToken}` }, signal: AbortSignal.timeout(10_000),
  });
  console.log(`E2E_BACKEND_RBAC ${JSON.stringify({ role, loginStatus: login.status, loginMs, privateStatus: denied.status, privateMs: Math.round(performance.now() - checkStart) })}`);
  expect(denied.status, `backend settings permission for ${role}`).toBe(403);
  if (role === 'moderator') {
    const users = await fetch(`${E2E_BACKEND_URL}/api/v1/users`, {
      headers: { authorization: `Bearer ${session.accessToken}` }, signal: AbortSignal.timeout(10_000),
    });
    console.log(`E2E_BACKEND_USERS ${JSON.stringify({ role, status: users.status })}`);
    expect(users.status, 'backend users.read permission for moderator').toBe(403);
  }
}

async function expectDeniedRedirect(page: import('@playwright/test').Page, role: 'moderator' | 'writer' | 'komentator', forbiddenHeading: string) {
  // AdminLayout intentionally redirects missing-permission users to the
  // role-specific safe landing; the denial banner can be transient.
  const landing = { moderator: '/admin', writer: '/admin/vijesti', komentator: '/admin/live' }[role];
  await expect.poll(() => new URL(page.url()).pathname).toBe(landing);
  await expect(page.getByRole('heading', { name: forbiddenHeading, exact: true, level: 1 })).toHaveCount(0);
  await expect(page.locator('main')).toBeVisible();
  console.log(`E2E_DENIAL_TRACE ${JSON.stringify({ role, path: new URL(page.url()).pathname, forbiddenHeading })}`);
}

test.describe('All 6 RBAC roles: login, landing, forbidden routes & cross-tab logout signal', () => {
  test('Administrator lands on KPI dashboard and can reach settings & users [route:/prijava] [route:/admin] [route:/admin/postavke] [route:/admin/korisnici]', async ({
    page,
  }) => {
    const guard = attachConsoleErrorGuard(page);
    await loginAs(page, 'admin');
    await expect(page).toHaveURL(/\/admin\/?$/);
    await expect(page.locator('main')).toBeVisible();

    await page.goto('/admin/postavke');
    await expect(page.locator('main')).toBeVisible();
    await expect(page.getByText(/Nemate dozvolu|Nemate pristup/i)).toHaveCount(0);

    await page.goto('/admin/korisnici');
    await expect(page.locator('main')).toBeVisible();
    await expect(page.getByText(/Nemate dozvolu|Nemate pristup/i)).toHaveCount(0);

    // Command palette (⌘K) must remain OFF by default (F5-0)
    await page.keyboard.press('Control+k');
    await expect(page.getByRole('dialog', { name: /Brza navigacija|Command/i })).toHaveCount(0);

    guard.assertClean();
  });

  test('Moderator lands on content queue and is blocked from Administrator-only /admin/postavke and /admin/korisnici [route:/admin/komunikacije]', async ({
    page,
  }) => {
    const guard = attachConsoleErrorGuard(page);
    await loginAs(page, 'moderator');
    await backendSettingsDenial('moderator');
    await expect(page).toHaveURL(/\/admin\/?$/);

    // Permitted route
    await page.goto('/admin/komunikacije');
    await expect(page.locator('main')).toBeVisible();

    // Forbidden admin routes must deny access without leaking settings
    await page.goto('/admin/postavke');
    await expectDeniedRedirect(page, 'moderator', 'Postavke');

    await page.goto('/admin/korisnici');
    await expectDeniedRedirect(page, 'moderator', 'Korisnici i uloge');

    guard.assertClean();
  });

  test('Writer lands on editorial desk, accesses /admin/vijesti, and is blocked from /admin/postavke and /admin/live [route:/admin/vijesti]', async ({
    page,
  }) => {
    const guard = attachConsoleErrorGuard(page);
    await loginAs(page, 'writer');
    await backendSettingsDenial('writer');
    await expect(page).toHaveURL(/\/admin\/?$/);

    await page.goto('/admin/vijesti');
    await expect(page.locator('main')).toBeVisible();

    await page.goto('/admin/live');
    await expectDeniedRedirect(page, 'writer', 'Live centar');

    await page.goto('/admin/postavke');
    await expectDeniedRedirect(page, 'writer', 'Postavke');

    guard.assertClean();
  });

  test('Komentator lands on Matchday dashboard, accesses /admin/live and is blocked from /admin/vijesti and /admin/postavke [route:/admin/live]', async ({
    page,
  }) => {
    const guard = attachConsoleErrorGuard(page);
    await loginAs(page, 'komentator');
    await backendSettingsDenial('komentator');
    await expect(page).toHaveURL(/\/admin\/?$/);
    await expect(page.getByRole('heading', { name: 'Matchday Live Desk' })).toBeVisible();
    await page.getByRole('link', { name: 'Svi mečevi' }).click();
    await expect(page).toHaveURL(/\/admin\/live/);
    await expect(page.locator('main')).toBeVisible();

    await page.goto('/admin/vijesti');
    await expectDeniedRedirect(page, 'komentator', 'Vijesti');

    await page.goto('/admin/postavke');
    await expectDeniedRedirect(page, 'komentator', 'Postavke');

    guard.assertClean();
  });

  test('Redar lands on /admin/scan in exclusive gate mode and is blocked from other admin routes [route:/admin/scan]', async ({
    page,
  }) => {
    const guard = attachConsoleErrorGuard(page);
    await loginAs(page, 'redar');
    await expect(page).toHaveURL(/\/admin\/scan/);
    await expect(page.getByLabel('Ručni unos QR koda')).toBeVisible();

    // Sidebar navigation is hidden in exclusive Redar gate mode
    await expect(page.locator('aside nav a[href="/admin/postavke"]')).toHaveCount(0);

    await page.goto('/admin/korisnici');
    await expect(page.getByText(/Nemate pristup|Nemate dozvolu|Zabranjen pristup/i).first()).toBeVisible();

    guard.assertClean();
  });

  test('Član lands on /moj-racun, cannot enter /admin, and logout writes ONLY a timestamp signal to localStorage [route:/moj-racun]', async ({
    page,
  }) => {
    const guard = attachConsoleErrorGuard(page);
    await loginAs(page, 'clan');
    await expect(page).toHaveURL(/\/moj-racun/);
    await expect(page.getByRole('heading', { name: /Moj račun/i })).toBeVisible();

    // Direct navigation to /admin redirects non-staff member back to /moj-racun (Q4)
    await page.goto('/admin');
    await page.waitForURL(/\/moj-racun/, { timeout: 10_000 });

    // Logout must write ONLY a numeric timestamp signal in localStorage (zero tokens/PII)
    await page.getByRole('button', { name: /Odjava|Odjavi se|Sign out/i }).first().click();
    await page.waitForURL(/\/prijava|\/$/, { timeout: 10_000 });

    const storageSnapshot = await page.evaluate(() => {
      const entries: Record<string, string> = {};
      for (let i = 0; i < window.localStorage.length; i += 1) {
        const key = window.localStorage.key(i);
        if (key) entries[key] = window.localStorage.getItem(key) ?? '';
      }
      return entries;
    });

    expect(storageSnapshot.fk_auth_logout_at).toMatch(/^\d+$/);
    const serialized = JSON.stringify(storageSnapshot);
    expect(serialized).not.toContain('eyJ');
    expect(serialized).not.toContain('accessToken');
    expect(serialized).not.toContain('refreshToken');
    expect(serialized).not.toContain('clan@e2e.fkgracanica.test');

    guard.assertClean();
  });
});
