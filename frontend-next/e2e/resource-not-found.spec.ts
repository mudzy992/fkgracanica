import { expect, test } from './helpers/observed-test';

for (const language of ['bs', 'en'] as const) {
  test(`missing club, player and match pages return localized HTTP 404 (${language})`, async ({ page, baseURL }) => {
    if (!baseURL) throw new Error('E2E base URL is required');
    await page.context().addCookies([{ name: 'fk_lang', value: language, url: baseURL }]);
    const cases = [
      { route: '/klub/e2e-nepostojeci-klub', bs: 'Klub nije pronađen', en: 'Club not found' },
      { route: '/igrac/e2e-nepostojeci-igrac', bs: 'Igrač nije pronađen', en: 'Player not found' },
      { route: '/utakmice/e2e-nepostojeca-utakmica', bs: 'Utakmica nije pronađena', en: 'Match not found' },
      { route: '/live/e2e-nepostojeca-utakmica', bs: 'Utakmica nije pronađena', en: 'Match not found' },
    ];
    for (const item of cases) {
      const response = await page.goto(item.route);
      expect(response?.status(), item.route).toBe(404);
      await expect(page.getByRole('heading', { name: item[language], exact: true })).toBeVisible();
      await expect(page.getByRole('link', { name: language === 'en' ? 'Back to league' : 'Nazad na ligu' })).toHaveAttribute('href', '/liga');
    }
  });
}
