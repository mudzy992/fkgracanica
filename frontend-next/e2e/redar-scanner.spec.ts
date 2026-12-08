import { execFileSync } from 'node:child_process';
import { expect, test } from './helpers/observed-test';
import {
  attachConsoleErrorGuard,
  E2E_TICKET_QR,
  loginAs,
  ROLE_USERS,
} from './helpers/e2e-env';

test.describe('Redar QR Scanner (manual input + strict PII minimization)', () => {
  test('validates ticket once, flags duplicate second scan, rejects invalid code, and never fetches/renders holder PII [route:/admin/scan]', async ({
    page,
  }) => {
    // A failed attempt may already have consumed the one-use ticket. Reset only
    // that isolated fixture before a retry, with the shared fail-closed DB guard.
    if (test.info().retry) {
      execFileSync(process.execPath, ['../scripts/e2e/reset-scanner-ticket.mjs'], {
        env: { ...process.env, ALLOW_E2E_SEED: '1' }, stdio: 'ignore',
      });
    }
    const guard = attachConsoleErrorGuard(page);

    const apiRequests: string[] = [];
    page.on('request', (req) => {
      if (req.url().includes('/api/backend/')) {
        apiRequests.push(`${req.method()} ${new URL(req.url()).pathname}`);
      }
    });

    await loginAs(page, 'redar');
    await expect(page).toHaveURL(/\/admin\/scan/);

    const manualInput = page.getByLabel('Ručni unos QR koda');
    await expect(manualInput).toBeVisible();

    const validateBtn = page.getByRole('button', { name: /Validiraj ulaz|Provjeri/i }).last();

    // 1. First scan of seeded PAID ticket -> valid admission
    await manualInput.fill(E2E_TICKET_QR);
    const firstScan = page.waitForResponse((response) => response.url().endsWith('/ticketing/validate') && response.request().method() === 'POST');
    await validateBtn.click();
    const accepted = await firstScan;
    expect(accepted.ok(), 'the real backend must accept the first scan').toBe(true);
    const acceptedBody = await accepted.json();
    expect(acceptedBody.kind).toBe('ticket');
    expect(acceptedBody.status).toBe('USED');
    await expect(page.getByRole('status').getByText('DOZVOLJEN ULAZ', { exact: true })).toBeVisible();

    // 2. Second scan of the exact same ticket -> duplicate / already used rejection
    await manualInput.fill(E2E_TICKET_QR);
    const duplicateScan = page.waitForResponse((response) => response.url().endsWith('/ticketing/validate') && response.request().method() === 'POST');
    await validateBtn.click();
    expect((await duplicateScan).status()).toBe(400);
    await expect(page.getByRole('status').getByText('VEĆ ISKORIŠTENA ULAZNICA', { exact: true })).toBeVisible();

    // 3. Invalid QR code -> invalid rejection
    await manualInput.fill('ticket_invalid_0000000000000000000000000000');
    const invalidScan = page.waitForResponse((response) => response.url().endsWith('/ticketing/validate') && response.request().method() === 'POST');
    await validateBtn.click();
    expect((await invalidScan).status()).toBe(404);
    await expect(page.getByRole('status').getByText('ODBIJEN ULAZ', { exact: true })).toBeVisible();

    // Exercise the exact retry reset against the isolated CI database, then
    // prove the consumed ticket is accepted once again by the real backend.
    execFileSync(process.execPath, ['../scripts/e2e/reset-scanner-ticket.mjs'], {
      env: { ...process.env, ALLOW_E2E_SEED: '1' }, stdio: 'ignore',
    });
    await manualInput.fill(E2E_TICKET_QR);
    const resetScan = page.waitForResponse((response) => response.url().endsWith('/ticketing/validate') && response.request().method() === 'POST');
    await validateBtn.click();
    const afterReset = await resetScan;
    expect(afterReset.status(), 'reset fixture must be accepted by the real backend').toBe(201);
    expect((await afterReset.json()).status).toBe('USED');
    await expect(page.getByRole('status').getByText('DOZVOLJEN ULAZ', { exact: true })).toBeVisible();

    // 4. PII minimization assertion: Redar scanner must NEVER fetch user/member/admin-order lists
    const forbiddenFetches = apiRequests.filter((r) =>
      /\/api\/backend\/(users|membership|ticketing\/admin\/orders)/.test(r),
    );
    expect(forbiddenFetches, `Redar scanner made forbidden PII requests: ${forbiddenFetches.join(', ')}`).toEqual([]);

    // Ticket holder's email address must NEVER appear in the Redar scanner DOM
    const bodyText = (await page.locator('main').innerText()).toLowerCase();
    expect(bodyText).not.toContain(ROLE_USERS.clan.email.toLowerCase());

    // Chromium reports expected HTTP failures as console resource errors. Each
    // must match the validated endpoint and status exactly; all others still fail.
    guard.assertClean([
      { path: '/api/backend/ticketing/validate', status: 400 },
      { path: '/api/backend/ticketing/validate', status: 404 },
    ]);
  });
});
