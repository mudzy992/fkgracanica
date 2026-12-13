import { expect, test } from './helpers/observed-test';
import { E2E_BACKEND_URL } from './helpers/e2e-env';

for (const [slug, title] of [['privatnost', 'E2E test privatnosti'], ['uslovi', 'E2E test uslova']]) {
  test(`isolated published CMS fixture ${slug} renders on the real backend`, async ({ page }) => {
    const backend = await fetch(`${E2E_BACKEND_URL}/api/v1/cms/pages/${slug}`);
    expect(backend.status).toBe(200);
    const body = await backend.json() as { slug: string; status: string; title: string };
    expect(body).toMatchObject({ slug, status: 'PUBLISHED', title });
    const response = await page.goto(`/p/${slug}`);
    expect(response?.status()).toBe(200);
    // Vite PageRenderer uses the page title for SEO; an empty section list renders no heading.
    expect(body).toHaveProperty('title', title);
    await expect(page).toHaveTitle(title);
    await expect(page.locator('main')).toBeVisible();
    await expect(page.getByRole('heading', { name: title, exact: true })).toHaveCount(0);
  });
}
