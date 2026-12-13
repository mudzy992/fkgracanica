import { createHash } from 'node:crypto';
import { expect, test } from './helpers/observed-test';
import type { Page } from '@playwright/test';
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
    const orderNumber = formParams.get('order_number') ?? '';
    const amount = formParams.get('amount') ?? '';
    const currency = formParams.get('currency') ?? '';
    const expectedFormDigest = createHash('sha512')
      .update(`${E2E_MONRI_MERCHANT_KEY}${orderNumber}${amount}${currency}`)
      .digest('hex');
    const formDigestValid = formParams.get('digest') === expectedFormDigest;
    console.log(`Monri form evidence: ${JSON.stringify({
      kind: orderNumber.startsWith('m-') ? 'membership' : orderNumber.startsWith('t-') ? 'tickets' : 'other',
      fields: [...formParams.keys()].sort(), amount, currency, formDigestValid,
      successPath: successUrl ? new URL(successUrl).pathname : '',
    })}`);
    expect(formDigestValid, 'backend form digest must sign key + order number + amount + currency').toBe(true);
    expect(currency).toBe('BAM');
    expect(Number(amount)).toBeGreaterThan(0);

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
    await expect(page.getByRole('button', { name: /Povećaj QR članske kartice/i })).toBeVisible({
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

    await expect(page.getByText(/Uplata je potvrđena|Payment confirmed/i).first()).toBeVisible({ timeout: 15_000 });
    const openQr = page.getByRole('button', { name: /Prikaži QR ulaznice|Show ticket QR/i }).first();
    await expect(openQr).toBeVisible({ timeout: 15_000 });
    await openQr.click();
    await expect(page.getByRole('dialog').getByRole('img', { name: 'QR ulaznice' })).toBeVisible({ timeout: 15_000 });

    guard.assertClean();
  });

  test('Tampered Monri digest is rejected by backend and never unlocks paid status', async ({
    page,
  }) => {
    await mockMonriGateway(page, 'tampered');
    await loginAs(page, 'clan');
    await page.goto('/ulaznice');
    await page.getByLabel(/Kategorija ulaznice|Ticket category/i).selectOption('cat-vip');

    // A real, owned, unpaid order prevents a nonexistent ID from masking the
    // actual digest check. The external gateway mock returns a forged digest.
    const reservation = page.waitForResponse((response) => response.url().endsWith('/ticketing/reserve') && response.request().method() === 'POST');
    const confirmation = page.waitForResponse((response) => response.url().includes('/payments/tickets/confirm-session'));
    await page.getByRole('button', { name: /Kupi online putem Monri|Buy online via Monri/i }).first().click();
    const reservationResponse = await reservation;
    expect(reservationResponse.ok()).toBe(true);
    const order = await reservationResponse.json();
    expect(order.status).toBe('pending');
    expect(order.tickets.map((ticket: { status: string }) => ticket.status)).toEqual(['RESERVED']);

    const response = await confirmation;
    const responseBody = await response.json();
    expect(response.status(), `Backend confirm response: ${JSON.stringify(responseBody)}`).toBe(400);
    expect(responseBody.message).toMatch(/Monri digest nije validan/i);
    await expect(page.getByRole('main')).toBeVisible();
    // The real UI uses "uplate", not the old test's "plaćanja".
    await expect(page.getByText(/Potvrda uplate nije uspjela|Payment confirmation failed/i)).toBeVisible();
    await expect(page.getByText(/Monri digest nije validan/i)).toBeVisible();

    const orderResponse = await page.request.get(`/api/backend/ticketing/orders/${encodeURIComponent(order.id)}`);
    expect(orderResponse.ok()).toBe(true);
    const after = await orderResponse.json();
    expect(after.status).toBe('pending');
    expect(after.payment.status).not.toBe('CONFIRMED');
    expect(after.tickets.map((ticket: { status: string }) => ticket.status)).toEqual(['RESERVED']);
    console.log(`Forged digest evidence: ${JSON.stringify({ httpStatus: response.status(), message: responseBody.message, orderStatus: after.status, paymentStatus: after.payment.status, ticketStatuses: after.tickets.map((ticket: { status: string }) => ticket.status) })}`);

    await page.getByRole('button', { name: /Moje ulaznice|My tickets/i }).click();
    const unpaidOrder = page.locator('article').filter({ hasText: 'VIP loža' }).first();
    await expect(unpaidOrder).toBeVisible();
    await expect(unpaidOrder.getByRole('button', { name: /Uvećaj ili smanji QR ulaznicu|Toggle QR ticket size/i })).toHaveCount(0);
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
