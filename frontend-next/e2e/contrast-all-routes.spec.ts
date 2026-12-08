import AxeBuilder from '@axe-core/playwright';
import { expect, test } from './helpers/observed-test';
import type { Browser, BrowserContext, Page } from '@playwright/test';
import { E2E_BACKEND_URL, loginAs, type E2eRoleKey } from './helpers/e2e-env';
import { matrixContrastRoutes } from './helpers/matrix-contrast-routes';
import { navigationFailure, type UnscannedReason } from './helpers/contrast-status';

type JsonObject = Record<string, unknown>;
type Finding = { route: string; theme: string; kind: string; detail: unknown };

function first(value: unknown): JsonObject | undefined {
  const list = Array.isArray(value) ? value : value && typeof value === 'object' ? (value as JsonObject).data : undefined;
  return Array.isArray(list) && list[0] && typeof list[0] === 'object' ? list[0] as JsonObject : undefined;
}
async function api(endpoint: string): Promise<unknown> {
  try {
    const response = await fetch(`${E2E_BACKEND_URL}/api/v1${endpoint}`, { signal: AbortSignal.timeout(5000) });
    return response.ok ? await response.json() : null;
  } catch { return null; }
}
function prop(value: unknown, key: string): string | undefined {
  if (typeof value !== 'object' || value === null) return undefined;
  const field = (value as JsonObject)[key];
  return typeof field === 'string' && field ? field : undefined;
}
async function fixtures(): Promise<Record<string, string | undefined>> {
  const [news, matches, players, gallery, club, home] = await Promise.all([
    api('/news/published'), api('/matches'), api('/players'), api('/gallery'), api('/clubs/own'), api('/cms/pages/home'),
  ]);
  return {
    newsSlug: prop(first(news), 'slug'), newsId: prop(first(news), 'id'), matchId: prop(first(matches), 'id'),
    playerId: prop(first(players), 'id'), gallerySlug: prop(first(gallery), 'slug'), galleryId: prop(first(gallery), 'id'),
    clubSlug: prop(club, 'slug'), cmsId: prop(home, 'id'), cmsSlug: prop(home, 'slug'),
  };
}
function resolveRoute(route: string, values: Record<string, string | undefined>): string | null {
  if (!route.includes('[')) return route;
  const key = route.startsWith('/admin/vijesti/') ? 'newsId'
    : route.startsWith('/vijesti/') ? 'newsSlug'
      : route.startsWith('/admin/galerija/') ? 'galleryId'
        : route.startsWith('/galerija/') ? 'gallerySlug'
          : route.startsWith('/igrac/') || route.startsWith('/admin/igraci/') ? 'playerId'
            : route.startsWith('/klub/') ? 'clubSlug'
              : route.startsWith('/admin/stranice/') || route.startsWith('/admin/cms/pages/') ? 'cmsId'
                : route.startsWith('/p/') ? 'cmsSlug'
                  : route.includes('utakmice/') || route.includes('/live/') ? 'matchId' : '';
  const value = values[key];
  return value ? route.replace(/\[(?:slug|id)\]/, encodeURIComponent(value)) : null;
}
async function makePage(browser: Browser, baseURL: string, theme: string, role?: E2eRoleKey): Promise<{ context: BrowserContext; page: Page | null; error?: string }> {
  const context = await browser.newContext({ baseURL, reducedMotion: 'reduce' });
  const page = await context.newPage();
  // Each theme has its own contexts. Set before every document's scripts so a
  // previous page's React state cannot overwrite the next navigation's mode.
  await page.addInitScript((mode) => localStorage.setItem('fk_theme', mode), theme);
  page.setDefaultNavigationTimeout(12000);
  try {
    if (role) await loginAs(page, role);
    else await page.goto('/');
    return { context, page };
  } catch (error) { return { context, page: null, error: String(error) }; }
}

test('matrix public/admin pages: collect all WCAG AA failures in dark and light', async ({ browser, baseURL }, testInfo) => {
  test.setTimeout(24 * 60 * 1000);
  expect(baseURL, 'E2E base URL is required').toBeTruthy();
  if (!baseURL) throw new Error('Missing base URL');
  const routes = matrixContrastRoutes();
  const values = await fixtures();
  const findings: Finding[] = [];
  const visited: Array<{ route: string; resolved: string; theme: string }> = [];
  const pagesToClose: BrowserContext[] = [];
  try {
    for (const theme of ['dark', 'light']) {
      const pages = {
        public: await makePage(browser, baseURL, theme),
        admin: await makePage(browser, baseURL, theme, 'admin'),
        redar: await makePage(browser, baseURL, theme, 'redar'),
        member: await makePage(browser, baseURL, theme, 'clan'),
      };
      pagesToClose.push(...Object.values(pages).map(({ context }) => context));
      for (const route of routes) await test.step(`${theme}: ${route}`, async () => {
        const role = route === '/admin/scan' ? 'redar' : route === '/moj-racun' ? 'member' : route.startsWith('/admin') ? 'admin' : 'public';
        // Public and member surfaces are dark-only under Q2. Admin retains both audits.
        if (theme === 'light' && (role === 'public' || role === 'member')) return;
        const { page, error } = pages[role];
        const resolved = resolveRoute(route, values);
        const unscanned = (reason: UnscannedReason, detail: unknown) => findings.push({ route, theme, kind: 'not-scanned', detail: { reason, role, resolved, detail } });
        if (!resolved || !page) {
          unscanned(!resolved ? 'missing-fixture' : 'session-setup', error ?? 'Missing seeded route fixture');
          return;
        }
        try {
          const response = await page.goto(resolved, { waitUntil: 'domcontentloaded' });
          const expectedUrl = new URL(resolved, baseURL);
          const actualUrl = new URL(page.url());
          const expectedPath = expectedUrl.pathname + expectedUrl.search;
          const actualPath = actualUrl.pathname + actualUrl.search;
          const reason = navigationFailure(response?.status(), expectedPath, actualPath);
          if (reason) {
            unscanned(reason, { status: response?.status(), actualPath });
            return;
          }
          const actualTheme = await page.locator('html').getAttribute('data-theme');
          if (actualTheme !== theme) {
            unscanned('theme-mismatch', { expected: theme, actual: actualTheme });
            return;
          }
          // Multiple main landmarks remain axe findings; they must not abort the scan.
          await expect(page.locator('main').first()).toBeVisible({ timeout: 5000 });
          const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
          visited.push({ route, resolved, theme });
          for (const violation of results.violations) findings.push({ route, theme, kind: violation.id, detail: violation.nodes.map((node) => ({ html: node.html, target: node.target, any: node.any.map((check) => check.data) })) });
          for (const incomplete of results.incomplete) findings.push({ route, theme, kind: `manual-review:${incomplete.id}`, detail: incomplete.nodes.map((node) => ({ html: node.html, target: node.target })) });
        } catch (error) { unscanned('timeout-or-test-error', String(error)); }
      });
    }
  } finally {
    await testInfo.attach('contrast-all-routes.json', { body: Buffer.from(JSON.stringify({ routes, visited, findings }, null, 2)), contentType: 'application/json' });
    await Promise.all(pagesToClose.map((context) => context.close()));
  }
  // Do not count incomplete/manual-review results as passing evidence; report
  // them separately while failing on actual violations and unscanned routes.
  const failures = findings.filter((finding) => !finding.kind.startsWith('manual-review:'));
  const summary = failures.map(({ route, theme, kind }) => ({ route, theme, kind }));
  expect(summary, `WCAG failures/unscanned routes (full node details in contrast-all-routes.json): ${JSON.stringify(summary)}`).toEqual([]);
});
