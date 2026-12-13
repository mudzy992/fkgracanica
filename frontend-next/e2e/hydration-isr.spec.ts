import { expect, test } from './helpers/observed-test';
import { fetchFirstPublishedNewsSlug, fetchPublicMatches } from './helpers/e2e-env';
import { isHydrationDiagnostic } from './helpers/hydration-diagnostics';

// Direct document requests exercise server/ISR HTML, not only client navigation.
for (const timezoneId of ['UTC', 'Europe/Sarajevo']) {
  test(`ISR detail pages hydrate cleanly (${timezoneId}) [route:/vijesti/[slug]] [route:/utakmice/[id]]`, async ({ browser, baseURL }) => {
    expect(baseURL, 'E2E base URL is required').toBeTruthy();
    const slug = await fetchFirstPublishedNewsSlug();
    const match = (await fetchPublicMatches()).find((row) => row.status === 'LIVE');
    expect(slug, 'A published news fixture is required').toBeTruthy();
    expect(match, 'A live match fixture is required').toBeDefined();
    if (!slug || !match) throw new Error('Missing ISR detail fixtures');
    for (const route of [`/vijesti/${encodeURIComponent(slug)}`, `/utakmice/${encodeURIComponent(match.id)}`]) {
      const context = await browser.newContext({ timezoneId, baseURL });
      try {
        const page = await context.newPage();
        const errors: string[] = [];
        page.on('pageerror', (error) => errors.push(error.message));
        page.on('console', (message) => {
          if (message.type() === 'error' && isHydrationDiagnostic(message.text())) errors.push(message.text());
        });
        const response = await page.goto(route);
        expect(response?.status(), `${route} must render a real fixture`).toBe(200);
        await expect(page.locator('main h1')).toBeVisible();
        // A working toggle proves hydration completed before checking errors.
        const toggle = page.getByRole('button', { name: 'Jezik: EN' });
        if (await toggle.isHidden()) await page.getByRole('button', { name: 'Otvori meni' }).click();
        await toggle.click();
        await expect(page.locator('html')).toHaveAttribute('lang', 'en');
        expect(errors, `Hydration/page errors on ${route} (${timezoneId})`).toEqual([]);
      } finally {
        await context.close();
      }
    }
  });
}
