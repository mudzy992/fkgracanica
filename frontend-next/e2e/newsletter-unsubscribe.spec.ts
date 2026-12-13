import { expect, test } from './helpers/observed-test';

test('unsubscribe renders loading then backend-authoritative success or neutral error', async ({ page }) => {
  let release!: () => void;
  const waiting = new Promise<void>(resolve => { release = resolve; });
  await page.route('**/api/backend/newsletter/unsubscribe?*', async route => {
    const token = new URL(route.request().url()).searchParams.get('token');
    if (token === 'valid') await waiting;
    await route.fulfill({ status: token === 'valid' ? 200 : 404, json: {} });
  });
  try {
    await page.goto('/newsletter/unsubscribe?token=valid', { waitUntil: 'domcontentloaded' });
    await expect(page.getByText('Obrađujemo zahtjev…')).toBeVisible();
    release();
    await expect(page.getByText('Odjavljeni ste. Više nećete primati newsletter.')).toBeVisible();
    await page.goto('/newsletter/unsubscribe?token=invalid');
    await expect(page.getByText('Link nije validan ili je već iskorišten.')).toBeVisible();
  } finally { release(); }
});
