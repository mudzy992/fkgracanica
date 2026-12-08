import { expect, test } from './helpers/observed-test';

test('premium feature flag matches its isolated project', async ({ page }, testInfo) => {
  const enabled = testInfo.project.name.endsWith('-premium-on');
  const response = await page.goto('/premium');
  expect(response?.status()).toBe(enabled ? 200 : 404);
  if (enabled) await expect(page.getByRole('heading', { name: 'Premium Fan Zona', exact: true })).toBeVisible();
});
