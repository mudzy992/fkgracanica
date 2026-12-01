import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { attachConsoleErrorGuard, loginAs } from './helpers/e2e-env';

const VIEWPORTS = [
  { name: '375px-mobile', width: 375, height: 812 },
  { name: '768px-tablet', width: 768, height: 1024 },
  { name: '1280px-desktop', width: 1280, height: 800 },
] as const;

const PUBLIC_ROUTES = [
  '/',
  '/vijesti',
  '/liga',
  '/clanstvo',
  '/ulaznice',
  '/o-klubu',
  '/prijava',
] as const;

test.describe('Responsive horizontal overflow (375/768/1280px) & WCAG 2.1 AA (@axe-core/playwright)', () => {
  for (const vp of VIEWPORTS) {
    test(`zero horizontal overflow across key public routes at ${vp.name}`, async ({ page }) => {
      const guard = attachConsoleErrorGuard(page);
      await page.setViewportSize({ width: vp.width, height: vp.height });

      for (const route of PUBLIC_ROUTES) {
        await page.goto(route, { waitUntil: 'domcontentloaded' });
        await expect(page.locator('main')).toBeVisible();

        const metrics = await page.evaluate(() => ({
          scrollWidth: document.documentElement.scrollWidth,
          clientWidth: document.documentElement.clientWidth,
        }));

        expect(
          metrics.scrollWidth,
          `Horizontal overflow on ${route} at ${vp.name}: scrollWidth=${metrics.scrollWidth} > clientWidth=${metrics.clientWidth}`,
        ).toBeLessThanOrEqual(metrics.clientWidth + 1);
      }

      guard.assertClean();
    });
  }

  test('zero horizontal overflow on Redar scanner & Member portal at 375px', async ({ browser }) => {
    const redarCtx = await browser.newContext({ viewport: { width: 375, height: 812 } });
    try {
      const page = await redarCtx.newPage();
      await loginAs(page, 'redar');
      await expect(page).toHaveURL(/\/admin\/scan/);
      const m = await page.evaluate(() => ({
        scrollWidth: document.documentElement.scrollWidth,
        clientWidth: document.documentElement.clientWidth,
      }));
      expect(m.scrollWidth).toBeLessThanOrEqual(m.clientWidth + 1);
    } finally {
      await redarCtx.close();
    }

    const memberCtx = await browser.newContext({ viewport: { width: 375, height: 812 } });
    try {
      const page = await memberCtx.newPage();
      await loginAs(page, 'clan');
      await expect(page).toHaveURL(/\/moj-racun/);
      const m = await page.evaluate(() => ({
        scrollWidth: document.documentElement.scrollWidth,
        clientWidth: document.documentElement.clientWidth,
      }));
      expect(m.scrollWidth).toBeLessThanOrEqual(m.clientWidth + 1);
    } finally {
      await memberCtx.close();
    }
  });

  test('WCAG 2.1 AA axe-core audit has zero critical/serious violations on core public & auth pages', async ({
    page,
  }) => {
    for (const route of ['/', '/vijesti', '/liga', '/o-klubu', '/clanstvo', '/ulaznice', '/prijava']) {
      await page.goto(route, { waitUntil: 'domcontentloaded' });
      await expect(page.locator('main')).toBeVisible();

      const results = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])
        .analyze();

      const severe = results.violations.filter(
        (v) => v.impact === 'critical' || v.impact === 'serious',
      );
      expect(
        severe,
        `WCAG critical/serious violations on ${route}:\n${JSON.stringify(
          severe.map((v) => ({ id: v.id, impact: v.impact, help: v.help, nodes: v.nodes.length })),
          null,
          2,
        )}`,
      ).toEqual([]);
    }
  });

  test('WCAG 2.1 AA axe-core audit on authenticated /moj-racun and /admin/scan', async ({
    browser,
  }) => {
    const memberCtx = await browser.newContext();
    try {
      const page = await memberCtx.newPage();
      await loginAs(page, 'clan');
      await expect(page).toHaveURL(/\/moj-racun/);
      const results = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])
        .analyze();
      const severe = results.violations.filter(
        (v) => v.impact === 'critical' || v.impact === 'serious',
      );
      // Capture only the affected control's non-sensitive accessibility state.
      // Axe's serialized HTML can be truncated while React updates the DOM.
      const buttonNameNodes = severe.filter((v) => v.id === 'button-name').flatMap((v) => v.nodes);
      const buttonDetails = await Promise.all(buttonNameNodes.map(async (node) => {
        const selector = node.target.filter((part): part is string => typeof part === 'string').join(' ');
        return page.locator(selector).first().evaluate((button) => ({
          text: button.textContent,
          ariaLabel: button.getAttribute('aria-label'),
          ariaHidden: button.getAttribute('aria-hidden'),
          outerHTML: button.outerHTML,
        })).catch(() => ({ detached: true }));
      }));
      expect(severe, `Member page button-name diagnostics: ${JSON.stringify(buttonDetails)}`).toEqual([]);
    } finally {
      await memberCtx.close();
    }

    const redarCtx = await browser.newContext();
    try {
      const page = await redarCtx.newPage();
      await loginAs(page, 'redar');
      await expect(page).toHaveURL(/\/admin\/scan/);
      const results = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])
        .analyze();
      const severe = results.violations.filter(
        (v) => v.impact === 'critical' || v.impact === 'serious',
      );
      expect(severe).toEqual([]);
    } finally {
      await redarCtx.close();
    }
  });
});
