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
