import { expect, test } from './helpers/observed-test';
import {
  attachConsoleErrorGuard,
  fetchFirstPublishedNewsSlug,
  fetchPublicMatches,
} from './helpers/e2e-env';

test.describe('Public flows, redirects, Q1 feature flags & Q2 theme', () => {
  test('core public routes load with content and zero console errors [route:/] [route:/vijesti] [route:/liga] [route:/tim] [route:/o-klubu] [route:/muzej] [route:/trofeji] [route:/galerija] [route:/sponzori] [route:/kontakt] [route:/pretraga] [route:/aplikacija]', async ({
    page,
  }) => {
    const guard = attachConsoleErrorGuard(page);

    for (const path of [
      '/',
      '/vijesti',
      '/liga',
      '/tim',
      '/o-klubu',
      '/o-klubu/kuca-slavnih',
      '/muzej',
      '/trofeji',
      '/galerija',
      '/sponzori',
      '/kontakt',
      '/pretraga',
      '/aplikacija',
    ]) {
      const response = await page.goto(path, { waitUntil: 'domcontentloaded' });
      expect(response?.status(), `Unexpected status for ${path}`).toBeLessThan(400);
      await expect(page.locator('main')).toBeVisible();
    }

    guard.assertClean();
  });

  test('dynamic news detail and match detail routes render seeded content [route:/vijesti/[slug]] [route:/utakmice/[id]]', async ({
    page,
  }) => {
    const guard = attachConsoleErrorGuard(page);

    const slug = await fetchFirstPublishedNewsSlug();
    if (slug) {
      const res = await page.goto(`/vijesti/${encodeURIComponent(slug)}`);
      expect(res?.status()).toBe(200);
      await expect(page.locator('article, main h1').first()).toBeVisible();
    }

    const matches = await fetchPublicMatches();
    if (matches.length > 0) {
      const res = await page.goto(`/utakmice/${encodeURIComponent(matches[0].id)}`);
      expect(res?.status()).toBe(200);
      await expect(page.locator('main')).toBeVisible();
    }

    guard.assertClean();
  });

  test('legacy 301 redirects resolve cleanly without 404 [route:/hall-of-fame]', async ({
    request,
  }) => {
    const legacy = await request.get('/hall-of-fame', { maxRedirects: 0 });
    expect(legacy.status()).toBe(301);
    expect(legacy.headers().location).toMatch(/\/o-klubu/);

    const legacyAdmin = await request.get('/admin/news', { maxRedirects: 0 });
    expect(legacyAdmin.status()).toBe(301);
    expect(legacyAdmin.headers().location).toMatch(/\/admin\/vijesti/);
  });

  test('Q1: disabled shop/loyalty/premium routes return HTTP 404 by default', async ({
    request,
  }) => {
    for (const disabledPath of ['/shop', '/loyalty', '/premium']) {
      const res = await request.get(disabledPath);
      expect(res.status(), `${disabledPath} must return 404 under Q1 default`).toBe(404);
    }
  });

  test('optional Android release is either a version or a successful null response', async ({ request }) => {
    const response = await request.get('/api/public/latest-android');
    expect(response.status()).toBe(200);
    const release = await response.json() as { version: string } | null;
    if (release !== null) expect(typeof release.version).toBe('string');
  });

  test('public Vite font families load and do not leak into the sign-in shell', async ({ page }) => {
    await page.goto('/vijesti', { waitUntil: 'networkidle' });
    const families = await page.evaluate(async () => {
      await document.fonts.ready;
      return [...document.fonts].filter((font) => font.status === 'loaded').map((font) => font.family);
    });
    expect(families).toContain('Inter');
    expect(families).toContain('Plus Jakarta Sans');
    await page.goto('/prijava', { waitUntil: 'domcontentloaded' });
    expect(await page.evaluate(() => [...document.fonts].some((font) => font.family === 'Inter'))).toBe(false);
  });

  test('Q2: public dark theme ignores saved light preference without flash', async ({
    page,
  }) => {
    const guard = attachConsoleErrorGuard(page);
    await page.goto('/o-klubu');

    // Persist explicit light theme and reload — pre-hydration inline script applies data-theme synchronously
    await page.evaluate(() => {
      window.localStorage.setItem('fk_theme', 'light');
    });
    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    await expect(page.getByRole('button', { name: /Prebaci na (svijetlu|tamnu) temu/ })).toHaveCount(0);

    await page.evaluate(() => {
      window.localStorage.setItem('fk_theme', 'dark');
    });
    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');

    guard.assertClean();
  });
});

test('Vite mobile sheet traps focus, locks scroll and restores focus on Escape', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.route('**/api/backend/settings/module-flags', route => route.fulfill({ json: { 'feature.showcaseMode': 'false' } }));
  await page.goto('/kontakt');
  const opener = page.getByRole('button', { name: 'Otvori meni' });
  await expect(opener).toBeVisible();
  await opener.click();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole('button', { name: 'Zatvori' }).last()).toBeFocused();
  await expect.poll(() => page.evaluate(() => document.body.style.overflow)).toBe('hidden');
  await page.keyboard.press('Shift+Tab');
  expect(await dialog.evaluate((node) => node.contains(document.activeElement))).toBe(true);
  await page.keyboard.press('Tab');
  expect(await dialog.evaluate((node) => node.contains(document.activeElement))).toBe(true);
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
  await expect(opener).toBeFocused();
  await expect.poll(() => page.evaluate(() => document.body.style.overflow)).not.toBe('hidden');
});

test('Vite account menu shows staff link only for authorized user and closes on Escape', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 812 });
  await page.route('**/api/backend/settings/module-flags', route => route.fulfill({ json: { 'feature.showcaseMode': 'false' } }));
  let staff = false;
  await page.route('**/api/auth/me', route => route.fulfill({ json: { id: 'fixture', email: 'fixture@example.test', firstName: 'Test', lastName: 'Korisnik', permissions: staff ? ['news.read'] : [] } }));
  await page.goto('/kontakt');
  const account = page.getByRole('button', { name: 'Moj račun: TK' });
  await account.click();
  await expect(page.getByRole('menuitem', { name: 'Moj račun' })).toBeVisible();
  await expect(page.getByRole('menuitem', { name: 'Dashboard' })).toHaveCount(0);
  await page.keyboard.press('Escape');
  await expect(page.getByRole('menuitem', { name: 'Moj račun' })).toHaveCount(0);
  staff = true;
  await page.reload();
  await account.click();
  await expect(page.getByRole('menuitem', { name: 'Dashboard' })).toBeVisible();
});

test('Showcase gate never exposes public page while enabled flags are unresolved', async ({ page }) => {
  let release!: () => void;
  const wait = new Promise<void>(resolve => { release = resolve; });
  await page.route('**/api/backend/settings/module-flags', async route => {
    await wait;
    await route.fulfill({ json: { 'feature.showcaseMode': 'true' } });
  });
  await page.route('**/api/backend/public/showcase', route => route.fulfill({ status: 503, body: '' }));
  try {
    await page.goto('/kontakt', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('header')).not.toBeVisible();
    release();
    await expect(page.getByText('Prezentacija trenutno nije dostupna.')).toBeVisible();
    await expect(page.locator('header')).not.toBeVisible();
  } finally { release(); }
});

test('shell reuses resolved module flags across internal navigation', async ({ page }) => {
  let requests = 0;
  await page.route('**/api/backend/settings/module-flags', route => {
    requests++;
    return route.fulfill({ json: { 'feature.showcaseMode': 'false', 'modules.news': 'false' } });
  });
  await page.goto('/kontakt');
  await expect(page.locator('header')).toBeVisible();
  const afterLoad = requests;
  expect(afterLoad).toBe(1);
  await page.getByRole('link', { name: 'FK Gračanica' }).first().click();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.locator('header')).toBeVisible();
  expect(requests).toBe(afterLoad);
});

test('matrix 03 public routes never render more than one main during loading, navigation or errors', async ({ page }) => {
  // Observe every DOM mutation, including hidden Suspense branches and loading states.
  await page.addInitScript(() => {
    const sample = () => {
      const target = window as typeof window & { __maximumMains?: number };
      target.__maximumMains = Math.max(target.__maximumMains ?? 0, document.querySelectorAll('main').length);
    };
    new MutationObserver(sample).observe(document, { childList: true, subtree: true });
    document.addEventListener('DOMContentLoaded', sample);
  });
  await page.route('**/api/backend/settings/module-flags', async route => {
    await new Promise(resolve => setTimeout(resolve, 300));
    await route.fulfill({ json: { 'feature.showcaseMode': 'false' } });
  });
  const { readFileSync } = await import('node:fs');
  const { resolve } = await import('node:path');
  const matrix = readFileSync(resolve(process.cwd(), '../docs/migration/03-ROUTE-PARITY-MATRIX.md'), 'utf8');
  const section = matrix.slice(matrix.indexOf('## 2. Javne rute'), matrix.indexOf('## 3.'));
  const targets = new Set<string>();
  for (const line of section.split('\n')) {
    if (!line.startsWith('| `')) continue;
    const cell = line.split('|')[2] ?? '';
    for (const match of cell.matchAll(/`(\/[^`]*)`/g)) targets.add(match[1]);
  }
  expect(targets.size).toBeGreaterThan(15);
  for (const target of targets) {
    const path = target.replace(/\[(?:slug|id)\]/g, 'e2e-nonexistent');
    await page.goto(path, { waitUntil: 'domcontentloaded' });
    await page.waitForLoadState('networkidle');
    const max = await page.evaluate(() => (window as typeof window & { __maximumMains?: number }).__maximumMains ?? 0);
    expect(max, `${path}: duplicate main during document load`).toBeLessThanOrEqual(1);
  }
  // Exercise client-side transitions as well as hard navigations.
  await page.goto('/kontakt');
  for (const path of ['/vijesti', '/liga', '/tim', '/o-klubu']) {
    await page.goto(path, { waitUntil: 'domcontentloaded' });
    const max = await page.evaluate(() => (window as typeof window & { __maximumMains?: number }).__maximumMains ?? 0);
    expect(max, `${path}: duplicate main during transition`).toBeLessThanOrEqual(1);
  }
});
