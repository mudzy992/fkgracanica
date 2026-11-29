import { expect, test } from '@playwright/test';

async function switchLanguage(page: import('@playwright/test').Page, current: 'bs' | 'en') {
  const accessibleName = current === 'bs' ? 'Change language to English' : 'Promijeni jezik na bosanski';
  const button = page.getByRole('button', { name: accessibleName });
  if (page.viewportSize()!.width < 640) {
    const menuName = current === 'bs' ? 'Otvori navigaciju' : 'Open navigation';
    await page.getByRole('button', { name: menuName }).click();
  }
  await button.click();
}

test('language choice updates html lang, translates shell labels, and persists after reload', async ({ page }) => {
  await page.goto('/o-klubu');
  await expect(page.locator('html')).toHaveAttribute('lang', 'bs');
  await switchLanguage(page, 'bs');

  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await expect(page.getByRole('navigation', { name: 'Quick links' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'About the club' })).toBeVisible();
  await expect.poll(() => page.evaluate(() => localStorage.getItem('fk_lang'))).toBe('en');

  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await expect(page.getByRole('heading', { name: 'About the club' })).toBeVisible();
  await expect(page.getByRole('navigation', { name: 'Quick links' })).toBeVisible();

  await page.goto('/vijesti');
  await expect(page.getByRole('heading', { name: 'News' })).toBeVisible();
  await page.goto('/galerija');
  await expect(page.getByRole('heading', { name: 'Gallery' })).toBeVisible();
  await page.goto('/o-klubu/kuca-slavnih');
  await expect(page.getByRole('heading', { name: 'Hall of Fame' })).toBeVisible();
  await page.goto('/tim');
  await expect(page.getByRole('heading', { name: 'First team' })).toBeVisible();
  await page.goto('/klub/nonexistent-club');
  await expect(page.getByRole('heading', { name: 'Club not found' })).toBeVisible();
  await page.goto('/igrac/nonexistent-player');
  await expect(page.getByRole('heading', { name: 'Player not found' })).toBeVisible();
  await page.goto('/liga');
  await expect(page.getByRole('heading', { name: 'League' })).toBeVisible();
  await page.goto('/utakmice/nonexistent-match');
  await expect(page.getByRole('heading', { name: 'Match not found' })).toBeVisible();
  await page.goto('/live/nonexistent-match');
  await expect(page.getByRole('heading', { name: 'Match not found' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Back to league' })).toBeVisible();

  await page.goto('/kontakt');
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await expect(page.getByRole('heading', { name: 'Contact' })).toBeVisible();
  await expect(page.getByRole('textbox', { name: 'Name' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Send message' })).toBeVisible();

  await switchLanguage(page, 'en');
  await expect(page.locator('html')).toHaveAttribute('lang', 'bs');
  await expect(page.getByRole('heading', { name: 'Kontakt' })).toBeVisible();
  await expect(page.getByRole('navigation', { name: 'Brze poveznice' })).toBeVisible();
});
