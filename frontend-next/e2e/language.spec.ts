import { expect, test } from './helpers/observed-test';
import { E2E_BACKEND_URL } from './helpers/e2e-env';

async function switchLanguage(page: import('@playwright/test').Page, current: 'bs' | 'en') {
  const accessibleName = current === 'bs' ? 'Jezik: EN' : 'Language: BS';
  const button = page.getByRole('button', { name: accessibleName });
  if (page.viewportSize()!.width < 640) {
    const menuName = current === 'bs' ? 'Otvori meni' : 'Open menu';
    await page.getByRole('button', { name: menuName }).click();
  }
  await button.click();
}

test('cookie preference selects English after hydration on first visit', async ({ page, baseURL }) => {
  if (!baseURL) throw new Error('E2E base URL is required');
  await page.context().addCookies([{ name: 'fk_lang', value: 'en', url: baseURL }]);
  await page.goto('/o-klubu');
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await expect(page.getByRole('heading', { name: /Naša priča\.|Od \d+\. srce Gračanice\./ })).toBeVisible();
  await expect(page.getByRole('navigation', { name: 'Quick links' })).toBeVisible();
});

test('language choice updates html lang, translates shell labels, and persists after reload', async ({ page }) => {
  // Vite displays CMS labels exactly as supplied, in both UI languages.
  await page.route('**/api/backend/cms/menus/main', route => route.fulfill({ json: { items: [{ label: 'O klubu', path: '/o-klubu' }] } }));
  await page.goto('/o-klubu');
  await expect(page.locator('html')).toHaveAttribute('lang', 'bs');
  // Vite keeps CMS labels unchanged when switching language. Capture the
  // actual CMS/fallback label rather than imposing a Next-only translation.
  const originalLabel = await page.getByRole('navigation', { name: 'Brze poveznice' }).locator('a[href="/o-klubu"]').first().innerText();
  await switchLanguage(page, 'bs');

  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await expect(page.getByRole('navigation', { name: 'Quick links' })).toBeVisible();
  // Both main/mobile and footer navigation can contain this link after hydration.
  await expect(page.getByRole('navigation', { name: 'Quick links' }).getByRole('link', { name: originalLabel, exact: true })).toBeVisible();
  await expect.poll(() => page.evaluate(() => localStorage.getItem('fk_lang'))).toBe('en');
  await expect.poll(() => page.evaluate(() => document.cookie.split('; ').find((cookie) => cookie.startsWith('fk_lang=')))).toBe('fk_lang=en');

  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await expect(page.getByRole('heading', { name: /Naša priča\.|Od \d+\. srce Gračanice\./ })).toBeVisible();
  await expect(page.getByRole('navigation', { name: 'Quick links' })).toBeVisible();

  await page.goto('/vijesti');
  await expect(page.getByRole('heading', { name: 'News' })).toBeVisible();
  await page.goto('/galerija');
  await expect(page.getByRole('heading', { name: 'Gallery' })).toBeVisible();
  await page.goto('/o-klubu/kuca-slavnih');
  await expect(page.getByRole('heading', { name: 'Lica koja su zauvijek ucrtana u historiju' })).toBeVisible();
  // Vite TeamCinematicHero uses the seeded club's name in both languages,
  // falling back to the literal 'Prvi tim' only when no club exists.
  const ownResponse = await fetch(`${E2E_BACKEND_URL}/api/v1/clubs/own`);
  expect(ownResponse.ok).toBe(true);
  const ownClub = await ownResponse.json() as { name: string };
  expect(ownClub.name).toBeTruthy();
  await page.goto('/tim');
  await expect(page.getByRole('heading', { name: ownClub.name, exact: true, level: 1 })).toBeVisible();
  await page.goto('/klub/nonexistent-club');
  await expect(page.getByRole('heading', { name: 'Club not found' })).toBeVisible();
  await page.goto('/igrac/nonexistent-player');
  await expect(page.getByRole('heading', { name: 'Player not found' })).toBeVisible();
  await page.goto('/liga');
  // Vite LeagueCinematicHero uses the literal Liga in both languages.
  await expect(page.getByRole('heading', { name: 'Liga', exact: true, level: 1 })).toBeVisible();
  await page.goto('/utakmice/nonexistent-match');
  await expect(page.getByRole('heading', { name: 'Match not found' })).toBeVisible();
  await page.goto('/live/nonexistent-match');
  await expect(page.getByRole('heading', { name: 'Match not found' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Back to league' })).toBeVisible();

  await page.goto('/aplikacija');
  await expect(page.getByRole('heading', { name: 'App' })).toBeVisible();
  await page.goto('/clanstvo');
  // The registration form may asynchronously render a second heading containing “membership”.
  await expect(page.getByRole('heading', { name: 'Membership', exact: true, level: 1 })).toBeVisible();
  await page.goto('/muzej');
  await expect(page.getByRole('heading', { name: 'Museum' })).toBeVisible();
  await page.goto('/sponzori');
  await expect(page.getByRole('heading', { name: 'Sponsors', exact: true, level: 1 })).toBeVisible();
  await page.goto('/trofeji');
  await expect(page.getByRole('heading', { name: 'Trophies' })).toBeVisible();
  await page.goto('/ulaznice');
  // The asynchronously loaded sign-in prompt also contains “tickets”.
  // Assert the exact page title, not an ambiguous substring heading.
  await expect(page.getByRole('heading', { name: 'Tickets', exact: true, level: 1 })).toBeVisible();
  await page.goto('/pretraga');
  await expect(page.getByRole('heading', { name: 'Search' })).toBeVisible();
  await expect(page.getByRole('textbox', { name: 'Search term' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Search' })).toBeVisible();
  await page.goto('/premium');
  await expect(page.getByRole('heading', { name: 'Premium Fan Zone' })).toBeVisible();
  await page.goto('/premium/shop');
  await expect(page.getByRole('button', { name: 'Add to cart' }).first()).toBeVisible();
  await page.getByRole('button', { name: 'Add to cart' }).first().click();
  await page.goto('/premium/shop/cart');
  await expect(page.getByRole('button', { name: 'Remove' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Proceed to checkout' })).toBeVisible();
  await page.goto('/premium/shop/checkout');
  await expect(page.getByRole('button', { name: /Pay — stripe/i })).toBeVisible();
  await page.goto('/newsletter/unsubscribe');
  await expect(page.getByRole('heading', { name: 'We could not confirm your unsubscribe request' })).toBeVisible();

  await page.goto('/kontakt');
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await expect(page.getByRole('heading', { name: 'Contact', exact: true, level: 1 })).toBeVisible();
  await expect(page.getByRole('textbox', { name: 'Name' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Send message' })).toBeVisible();

  await switchLanguage(page, 'en');
  await expect(page.locator('html')).toHaveAttribute('lang', 'bs');
  await expect(page.getByRole('heading', { name: 'Kontakt', exact: true, level: 1 })).toBeVisible();
  await expect(page.getByRole('navigation', { name: 'Brze poveznice' })).toBeVisible();
});
