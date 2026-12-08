import { expect, test } from './helpers/observed-test';
import type { Page } from '@playwright/test';

async function traceRealtime(page: Page, matchId: string) {
  const cdp = await page.context().newCDPSession(page);
  const socketIds = new Set<string>();
  const evidence = { statuses: [] as number[], namespace: false, matchJoin: false, commentReceived: false };
  await cdp.send('Network.enable');
  cdp.on('Network.webSocketCreated', ({ requestId, url }) => {
    if (new URL(url).pathname.startsWith('/backend/socket.io/')) socketIds.add(requestId);
  });
  cdp.on('Network.webSocketHandshakeResponseReceived', ({ requestId, response }) => {
    if (socketIds.has(requestId)) evidence.statuses.push(response.status);
  });
  page.on('websocket', (ws) => {
    if (!new URL(ws.url()).pathname.startsWith('/backend/socket.io/')) return;
    ws.on('framesent', ({ payload }) => {
      const data = String(payload);
      if (data.startsWith('40/realtime')) evidence.namespace = true;
      if (data.includes('"match:join"') && data.includes(matchId)) evidence.matchJoin = true;
    });
    ws.on('framereceived', ({ payload }) => {
      if (String(payload).includes('"match:comment"')) evidence.commentReceived = true;
    });
  });
  return evidence;
}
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

    const spectatorPage = await spectatorContext.newPage();
    const commentatorPage = await commentatorContext.newPage();
    const spectatorTrace = await traceRealtime(spectatorPage, liveMatch.id);
    const commentatorTrace = await traceRealtime(commentatorPage, liveMatch.id);

    try {
      const spectatorGuard = attachConsoleErrorGuard(spectatorPage);
      const commentatorGuard = attachConsoleErrorGuard(commentatorPage);

      // 1. Open public Match Center on the live match
      await spectatorPage.goto(`/utakmice/${encodeURIComponent(liveMatch.id)}`);
      await expect(spectatorPage.locator('main')).toBeVisible();
      await expect.poll(() => spectatorTrace.statuses, { message: 'public WebSocket upgrade must be HTTP 101' }).toContain(101);
      await expect.poll(() => spectatorTrace.namespace, { message: 'production build must connect namespace /realtime via /backend/socket.io' }).toBe(true);
      await expect.poll(() => spectatorTrace.matchJoin, { message: 'public socket must join the seeded match room' }).toBe(true);

      let spectatorNavigations = 0;
      spectatorPage.on('framenavigated', (frame) => { if (frame === spectatorPage.mainFrame()) spectatorNavigations += 1; });

      // 2. Log in as Komentator and open the same match in Live Desk
      await loginAs(commentatorPage, 'komentator');
      await commentatorPage.goto(`/admin/live/${encodeURIComponent(liveMatch.id)}`);
      await expect(commentatorPage.locator('main')).toBeVisible();
      await expect.poll(() => commentatorTrace.statuses, { message: 'commentator WebSocket upgrade must be HTTP 101' }).toContain(101);
      await expect.poll(() => commentatorTrace.namespace, { message: 'commentator must connect namespace /realtime via /backend/socket.io' }).toBe(true);
      await expect.poll(() => commentatorTrace.matchJoin, { message: 'commentator socket must join the same match room' }).toBe(true);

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
      expect(spectatorTrace.commentReceived, 'public socket must receive match:comment').toBe(true);
      expect(spectatorNavigations, 'public page must not reload').toBe(0);
      await expect.poll(() => commentatorTrace.commentReceived, { message: 'commentator socket must receive match:comment' }).toBe(true);

      spectatorGuard.assertClean();
      commentatorGuard.assertClean();
    } finally {
      // Only protocol flags and status codes: never record cookies, tokens or full frames.
      const diagnostics = { spectator: spectatorTrace, commentator: commentatorTrace };
      console.log(`E2E_REALTIME_DIAGNOSTICS ${JSON.stringify(diagnostics)}`);
      await test.info().attach('realtime-protocol.json', {
        body: JSON.stringify(diagnostics, null, 2), contentType: 'application/json',
      });
      await spectatorContext.close();
      await commentatorContext.close();
    }
  });
});
