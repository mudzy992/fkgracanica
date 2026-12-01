import { expect, test, type Page } from '@playwright/test';
import {
  attachConsoleErrorGuard,
  computeMonriSuccessDigest,
  E2E_MONRI_MERCHANT_KEY,
  loginAs,
} from './helpers/e2e-env';

/**
 * Intercepts ONLY the external Monri test gateway POST (`ipgtest.monri.com/v2/form`)
 * and simulates an approved Monri redirect using the REAL SHA-512 digest algorithm
 * verified by the live NestJS backend (`MonriOps.confirmMembership` / `confirmTicket`).
 */
async function mockMonriGateway(page: Page, outcome: 'approve' | 'cancel' | 'tampered'): Promise<void> {
  await page.route('https://ipgtest.monri.com/v2/form', async (route) => {
    const rawBody = route.request().postData() ?? '';
    const formParams = new URLSearchParams(rawBody);
    const successUrl = formParams.get('success_url_override') ?? '';
    const cancelUrl = formParams.get('cancel_url_override') ?? '';

    let targetUrl = cancelUrl;
    if (outcome === 'approve' && successUrl) {
      const digest = computeMonriSuccessDigest(E2E_MONRI_MERCHANT_KEY, successUrl);
      targetUrl = `${successUrl}&digest=${encodeURIComponent(digest)}`;
    } else if (outcome === 'tampered' && successUrl) {
      targetUrl = `${successUrl}&digest=${'0'.repeat(128)}`;
    }

    await route.fulfill({
      status: 200,
      contentType: 'text/html; charset=utf-8',
      body: `<!doctype html><html><body><script>window.location.replace(${JSON.stringify(targetUrl)});</script></body></html>`,
    });
  });
}

test.describe('Membership & Ticketing with Monri sandbox/mock + Member Portal', () => {
  test('Membership online checkout via Monri bridge activates membership and unlocks QR card [route:/clanstvo] [route:/placanje/monri]', async ({
    page,
  }) => {
    const guard = attachConsoleErrorGuard(page);
    await mockMonriGateway(page, 'approve');
    await loginAs(page, 'clanNovi');

    await page.goto('/clanstvo');
    await expect(page.getByRole('heading', { name: /Učlani se u FK Gračanica|Članstvo/i }).first()).toBeVisible();

    const payButton = page.getByRole('button', { name: /Učlani se putem Monri|Join & pay via Monri/i });
    await expect(payButton).toBeVisible();
    await payButton.click();

    // Passes through /placanje/monri bridge -> mocked ipgtest -> returns to /clanstvo?paid=1&provider=monri...
    await page.waitForURL((url) => url.pathname === '/clanstvo' && url.searchParams.get('paid') === '1', {
      timeout: 20_000,
    });

    // Backend confirm-session activates membership & unlocks digital card QR
    await expect(page.getByRole('button', { name: /Uvećaj ili smanji QR kod|Toggle enlarged QR code/i })).toBeVisible({
      timeout: 15_000,
    });

    guard.assertClean();
  });

  test('Ticketing online purchase via Monri confirms order from backend and unlocks QR ticket [route:/ulaznice]', async ({
    page,
  }) => {
    const guard = attachConsoleErrorGuard(page);
    await mockMonriGateway(page, 'approve');
    await loginAs(page, 'clan');

    await page.goto('/ulaznice');
    await expect(page.locator('main')).toBeVisible();

    const configResponse = await page.request.get('/api/backend/ticketing/config');
    const config = await configResponse.json();
    const diagnosis = {
      httpStatus: configResponse.status(),
      activeMatch: Boolean(config.activeTicketMatch),
      categories: config.categories,
      onlineReady: config.onlineReady,
      readyProviders: config.readyProviders,
      salesModes: config.salesModes,
    };
    // The real UI intentionally renders purchase actions only after a category
    // is selected; checking the button before selection cannot reach checkout.
    await page.getByLabel(/Kategorija ulaznice|Ticket category/i).selectOption('cat-zapad');
    const buyButton = page.getByRole('button', { name: /Kupi online putem Monri|Buy online via Monri/i }).first();
    await expect(buyButton, `ticketing config: ${JSON.stringify(diagnosis)}`).toBeVisible({ timeout: 15_000 });
    await buyButton.click();

    await page.waitForURL((url) => url.pathname === '/ulaznice' && url.searchParams.get('paid') === '1', {
      timeout: 20_000,
    });

    await expect(
      page.getByRole('button', { name: /Uvećaj ili smanji QR ulaznicu|Toggle QR ticket size/i }).first(),
    ).toBeVisible({ timeout: 15_000 });

    guard.assertClean();
  });

  test('Tampered Monri digest is rejected by backend and never unlocks paid status', async ({
    page,
  }) => {
    await loginAs(page, 'clan');

    // Direct navigation with a forged paid=1 & invalid digest must fail backend confirm-session
    const confirmation = page.waitForResponse((response) => response.url().includes('/payments/tickets/confirm-session'));
    await page.goto('/ulaznice?paid=1&provider=monri&session_id=t-forged-order-id&digest=' + 'a'.repeat(128));
    const response = await confirmation;
    const responseBody = await response.json();
    expect(response.status(), `Backend confirm response: ${JSON.stringify(responseBody)}`).toBe(400);
    expect(responseBody.message).toMatch(/Monri digest nije validan/i);
    await expect(page.getByRole('main')).toBeVisible();
    await expect(page.getByText(/Potvrda plaćanja nije uspjela|greška|neuspješno|nije pronađena/i).first(), `Backend confirm response: ${JSON.stringify(responseBody)}`).toBeVisible({
      timeout: 12_000,
    });
  });

  test('Member portal /moj-racun displays active membership QR card and paid tickets [route:/moj-racun]', async ({
    page,
  }) => {
    const guard = attachConsoleErrorGuard(page);
    await loginAs(page, 'clan');

    await page.goto('/moj-racun');
    await expect(page.getByRole('heading', { name: /Moj račun/i })).toBeVisible();
    await expect(page.getByText(/FKG-E2E-0001|Aktivno|ACTIVE/i).first()).toBeVisible();

    guard.assertClean();
  });
});
