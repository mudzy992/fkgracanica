import { expect, test } from '@playwright/test';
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
    await validateBtn.click();
    await expect(page.getByText(/ULAZ ODOBREN|Validna|Odobreno/i).first()).toBeVisible({
      timeout: 10_000,
    });

    // 2. Second scan of the exact same ticket -> duplicate / already used rejection
    await manualInput.fill(E2E_TICKET_QR);
    await validateBtn.click();
    await expect(page.getByText(/Već iskorišten|iskorištena|VEĆ SKENIRANO|Odbijeno/i).first()).toBeVisible({
      timeout: 10_000,
    });

    // 3. Invalid QR code -> invalid rejection
    await manualInput.fill('ticket_invalid_0000000000000000000000000000');
    await validateBtn.click();
    await expect(page.getByText(/Neispravn|nije pronađena|Odbijeno|Nevažeć/i).first()).toBeVisible({
      timeout: 10_000,
    });

    // 4. PII minimization assertion: Redar scanner must NEVER fetch user/member/admin-order lists
    const forbiddenFetches = apiRequests.filter((r) =>
      /\/api\/backend\/(users|membership|ticketing\/admin\/orders)/.test(r),
    );
    expect(forbiddenFetches, `Redar scanner made forbidden PII requests: ${forbiddenFetches.join(', ')}`).toEqual([]);

    // Ticket holder's email address must NEVER appear in the Redar scanner DOM
    const bodyText = (await page.locator('main').innerText()).toLowerCase();
    expect(bodyText).not.toContain(ROLE_USERS.clan.email.toLowerCase());

    guard.assertClean();
  });
});
