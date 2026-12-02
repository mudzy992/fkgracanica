import crypto from 'node:crypto';
import { expect, type Page } from '@playwright/test';

export type E2eRoleKey =
  | 'admin'
  | 'moderator'
  | 'writer'
  | 'komentator'
  | 'redar'
  | 'clan'
  | 'clanNovi';

export const E2E_PASSWORD = process.env.E2E_PASSWORD ?? 'E2ePassword123!';
export const E2E_BACKEND_URL = (process.env.E2E_BACKEND_URL ?? 'http://127.0.0.1:3000').replace(/\/$/, '');
export const E2E_MONRI_MERCHANT_KEY =
  process.env.E2E_MONRI_MERCHANT_KEY ?? 'e2e-monri-merchant-key-0123456789';
export const E2E_TICKET_QR =
  process.env.E2E_TICKET_QR ?? 'ticket_e2e00000000000000000000000000001';

export const ROLE_USERS: Record<
  E2eRoleKey,
  {
    email: string;
    roleName: string;
    expectedLandingPrefix: string;
  }
> = {
  admin: {
    email: 'admin@e2e.fkgracanica.test',
    roleName: 'Administrator',
    expectedLandingPrefix: '/admin',
  },
  moderator: {
    email: 'moderator@e2e.fkgracanica.test',
    roleName: 'Moderator',
    expectedLandingPrefix: '/admin',
  },
  writer: {
    email: 'writer@e2e.fkgracanica.test',
    roleName: 'Writer',
    expectedLandingPrefix: '/admin',
  },
  komentator: {
    email: 'komentator@e2e.fkgracanica.test',
    roleName: 'Komentator',
    expectedLandingPrefix: '/admin',
  },
  redar: {
    email: 'redar@e2e.fkgracanica.test',
    roleName: 'Redar',
    expectedLandingPrefix: '/admin/scan',
  },
  clan: {
    email: 'clan@e2e.fkgracanica.test',
    roleName: 'Član',
    expectedLandingPrefix: '/moj-racun',
  },
  clanNovi: {
    email: 'clan-novi@e2e.fkgracanica.test',
    roleName: 'Član',
    expectedLandingPrefix: '/moj-racun',
  },
};

export function attachConsoleErrorGuard(page: Page): { assertClean: (expectedResourceErrors?: { path: string; status: number }[]) => void } {
  const consoleErrors: { text: string; url: string }[] = [];
  const pageErrors: string[] = [];

  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      consoleErrors.push({ text: msg.text(), url: msg.location().url });
    }
  });
  page.on('pageerror', (err) => {
    pageErrors.push(err.message);
  });

  return {
    assertClean: (expectedResourceErrors = []) => {
      expect(pageErrors, `Uncaught page errors:\n${pageErrors.join('\n')}`).toEqual([]);
      const remaining = [...consoleErrors];
      for (const { path, status } of expectedResourceErrors) {
        const index = remaining.findIndex(({ text, url }) => {
          let pathname = '';
          try { pathname = new URL(url).pathname; } catch { /* Not a resource URL. */ }
          return pathname === path && text.startsWith(`Failed to load resource: the server responded with a status of ${status} `);
        });
        expect(index, `Missing expected browser resource error HTTP ${status} on ${path}`).toBeGreaterThanOrEqual(0);
        remaining.splice(index, 1);
      }
      expect(remaining, `Unexpected browser console errors:\n${JSON.stringify(remaining)}`).toEqual([]);
    },
  };
}

export async function loginAs(page: Page, role: E2eRoleKey): Promise<void> {
  const account = ROLE_USERS[role];
  await page.goto('/prijava');
  await page.locator('input[type="email"]').fill(account.email);
  await page.locator('input[type="password"]').fill(E2E_PASSWORD);
  await page.getByRole('button', { name: /Prijavi se|Sign in/i }).click();
  await page.waitForURL((url) => url.pathname.startsWith(account.expectedLandingPrefix), {
    timeout: 15_000,
  });
}

/**
 * Mirrors backend/src/payments/monri-digest.util.ts `monriSuccessDigest` so the
 * Playwright Monri gateway mock returns a genuinely valid SHA-512 digest that
 * the real NestJS backend verifies against PostgreSQL.
 */
export function computeMonriSuccessDigest(merchantKey: string, urlWithoutDigest: string): string {
  return crypto
    .createHash('sha512')
    .update(`${merchantKey}${urlWithoutDigest}`, 'utf8')
    .digest('hex');
}

export interface E2eMatchSummary {
  id: string;
  status: string;
  venue?: string | null;
}

export async function fetchPublicMatches(): Promise<E2eMatchSummary[]> {
  const res = await fetch(`${E2E_BACKEND_URL}/api/v1/matches`);
  if (!res.ok) {
    throw new Error(`Failed to fetch public matches from backend: HTTP ${res.status}`);
  }
  const payload = (await res.json()) as E2eMatchSummary[] | { data?: E2eMatchSummary[] };
  return Array.isArray(payload) ? payload : (payload.data ?? []);
}

export async function fetchFirstPublishedNewsSlug(): Promise<string | null> {
  const res = await fetch(`${E2E_BACKEND_URL}/api/v1/news/published`);
  if (!res.ok) return null;
  const payload = (await res.json()) as Array<{ slug?: string }> | { data?: Array<{ slug?: string }> };
  const list = Array.isArray(payload) ? payload : (payload.data ?? []);
  return list[0]?.slug ?? null;
}
