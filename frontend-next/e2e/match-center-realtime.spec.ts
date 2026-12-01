import { expect, test } from '@playwright/test';
import {
  attachConsoleErrorGuard,
  fetchPublicMatches,
  loginAs,
} from './helpers/e2e-env';

test.describe('Match Center Realtime (Socket.IO /realtime synchronization)', () => {
  test('Komentator live commentary appears in public Match Center without reload [route:/utakmice/[id]] [route:/admin/live]', async ({
    browser,
  }) => {
    const matches = await fetchPublicMatches();
    const liveMatch = matches.find((m) => m.status === 'LIVE');
    expect(liveMatch, 'A seeded LIVE match is required for realtime coverage').toBeDefined();
    if (!liveMatch) throw new Error('No seeded LIVE match found');

    const spectatorContext = await browser.newContext();
    const commentatorContext = await browser.newContext();

    try {
      const spectatorPage = await spectatorContext.newPage();
      const commentatorPage = await commentatorContext.newPage();

      const spectatorGuard = attachConsoleErrorGuard(spectatorPage);
      const commentatorGuard = attachConsoleErrorGuard(commentatorPage);

      // 1. Open public Match Center on the live match
      await spectatorPage.goto(`/utakmice/${encodeURIComponent(liveMatch.id)}`);
      await expect(spectatorPage.locator('main')).toBeVisible();

      // 2. Log in as Komentator and open the same match in Live Desk
      await loginAs(commentatorPage, 'komentator');
      await commentatorPage.goto(`/admin/live/${encodeURIComponent(liveMatch.id)}`);
      await expect(commentatorPage.locator('main')).toBeVisible();

      const commentInput = commentatorPage.getByPlaceholder('Napiši komentar…').first();
      await expect(commentInput).toBeVisible({ timeout: 15_000 });

      const uniqueComment = `E2E realtime komentar ${Date.now()}`;
      await commentInput.fill(uniqueComment);
      await commentatorPage
        .getByRole('button', { name: /Pošalji|Dodaj komentar|Objavi/i })
        .first()
        .click();

      // 3. Verify Komentator desk reflects the comment
      await expect(commentatorPage.getByText(uniqueComment)).toBeVisible({ timeout: 12_000 });

      // 4. Verify public Match Center receives the comment via Socket.IO `/realtime` (no reload!)
      await expect(spectatorPage.getByText(uniqueComment)).toBeVisible({ timeout: 15_000 });

      spectatorGuard.assertClean();
      commentatorGuard.assertClean();
    } finally {
      await spectatorContext.close();
      await commentatorContext.close();
    }
  });
});
