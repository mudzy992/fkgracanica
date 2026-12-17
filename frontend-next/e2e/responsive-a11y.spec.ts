import AxeBuilder from '@axe-core/playwright';
import { expect, test } from './helpers/observed-test';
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
    test(`zero horizontal overflow across key public routes at ${vp.name} [route:/] [route:/vijesti] [route:/liga] [route:/clanstvo] [route:/ulaznice] [route:/o-klubu] [route:/prijava]`, async ({ page }) => {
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
      await expect(page.getByRole('heading', { name: /Moj račun/i })).toBeVisible();
      await expect(page.getByRole('region', { name: 'Digitalna članska kartica' })).toBeVisible();
      await expect(page.getByRole('region', { name: 'Moje ulaznice' })).toBeVisible();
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
    // Q2: public routes are dark-only; admin light remains covered separately.
    for (const theme of ['dark']) {
      await page.goto('/');
      await page.evaluate((value) => localStorage.setItem('fk_theme', value), theme);
      for (const route of ['/', '/vijesti', '/liga', '/o-klubu', '/clanstvo', '/ulaznice', '/prijava']) {
        await page.goto(route, { waitUntil: 'domcontentloaded' });
        await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
        await expect(page.locator('main')).toBeVisible();

        const results = await new AxeBuilder({ page })
          .withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])
          .analyze();

        if (route === '/vijesti' && theme === 'dark') {
          const measured = await page.evaluate(() => {
            // Canvas converts CSS oklab/color(srgb)/rgb into sRGB, including alpha.
            // Regex-parsing oklab channels as if they were sRGB gives false ratios.
            const canvas = document.createElement('canvas');
            canvas.width = canvas.height = 1;
            const context = canvas.getContext('2d', { willReadFrequently: true });
            if (!context) throw new Error('Canvas color conversion unavailable');
            const parse = (color: string): number[] => {
              context.clearRect(0, 0, 1, 1);
              context.fillStyle = color;
              context.fillRect(0, 0, 1, 1);
              const [r, g, b, a] = context.getImageData(0, 0, 1, 1).data;
              return [r, g, b, a / 255];
            };
            const blend = (front: number[], back: number[]) => {
              const alpha = front[3] ?? 1;
              return front.slice(0, 3).map((value, i) => value * alpha + back[i] * (1 - alpha));
            };
            const luminance = (rgb: number[]) => rgb.map((v) => v / 255).map((v) => v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4).reduce((sum, value, i) => sum + value * [0.2126, 0.7152, 0.0722][i], 0);
            return ['Sve', 'Klub'].map((label) => {
              const button = [...document.querySelectorAll('button')].find((item) => item.textContent?.trim() === label);
              if (!button) return { label, missing: true };
              const rawLayers: string[] = [];
              for (let node: HTMLElement | null = button; node; node = node.parentElement) rawLayers.push(getComputedStyle(node).backgroundColor);
              const background = rawLayers.slice().reverse().map(parse).reduce((color, layer) => blend(layer, color), [255, 255, 255]);
              const foreground = blend(parse(getComputedStyle(button).color), background);
              const [hi, lo] = [luminance(background), luminance(foreground)].sort((a, b) => b - a);
              return { label, rawLayers, foreground: foreground.map(Math.round), background: background.map(Math.round), ratio: Number(((hi + 0.05) / (lo + 0.05)).toFixed(2)) };
            });
          });
          console.log(`E2E_NEWS_DARK_CONTRAST ${JSON.stringify(measured)}`);
        }
        const severe = results.violations.filter(
          (v) => v.impact === 'critical' || v.impact === 'serious',
        );
        expect(
          severe,
          `WCAG critical/serious violations on ${route}:\ntheme=${theme}\n${JSON.stringify(
            severe.map((v) => ({ id: v.id, impact: v.impact, help: v.help, nodes: v.nodes.length })),
            null,
            2,
          )}`,
        ).toEqual([]);
      }
    }
  });

  test('WCAG 2.1 AA axe-core audit on authenticated /moj-racun and /admin/scan [route:/moj-racun] [route:/admin/scan]', async ({
    browser,
  }) => {
    const memberCtx = await browser.newContext();
    try {
      const page = await memberCtx.newPage();
      await loginAs(page, 'clan');
      await expect(page).toHaveURL(/\/moj-racun/);
      await expect(page.getByRole('heading', { name: /Moj račun/i })).toBeVisible();
      await expect(page.getByRole('region', { name: 'Digitalna članska kartica' })).toBeVisible();
      await expect(page.getByRole('region', { name: 'Moje ulaznice' })).toBeVisible();
      const results = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])
        .analyze();
      const severe = results.violations.filter(
        (v) => v.impact === 'critical' || v.impact === 'serious',
      );
      expect(severe).toEqual([]);
    } finally {
      await memberCtx.close();
    }

    const redarCtx = await browser.newContext();
    try {
      const page = await redarCtx.newPage();
      await loginAs(page, 'redar');
      await expect(page).toHaveURL(/\/admin\/scan/);
      // Audit the rendered scanner and its admin header, not an auth-loading shell.
      await expect(page.getByLabel('Ručni unos QR koda')).toBeVisible();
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
