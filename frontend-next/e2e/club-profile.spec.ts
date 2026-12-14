import { expect, test } from './helpers/observed-test';
import { E2E_BACKEND_URL } from './helpers/e2e-env';

test('real seeded club slug renders its public profile and unknown slug is a real 404 [route:/klub/[slug]]', async ({ page }) => {
  const response = await fetch(`${E2E_BACKEND_URL}/api/v1/clubs/own`);
  expect(response.ok).toBe(true);
  const club = await response.json() as { id: string; slug: string; name: string };
  expect(club.id).toBeTruthy(); expect(club.slug).toBeTruthy(); expect(club.name).toBeTruthy();
  const publicApi = await fetch(`${E2E_BACKEND_URL}/api/v1/clubs/public/${encodeURIComponent(club.slug)}`);
  expect(publicApi.status).toBe(200);
  // Contract from ClubPublicService.getBySlug: use the real seeded backend,
  // not a handwritten fixture. Validate the envelope and nested service outputs.
  const profile = await publicApi.json() as { club: { id: string; name: string; slug: string }; stadium: object | null; squad: { formation: { def: number; mid: number; fwd: number }; slots: unknown[] }; seasonStats: { season: object | null; standing: object | null; players: unknown[] }; participations: unknown[]; players: unknown[] };
  expect(profile.club).toMatchObject({ id: club.id, name: club.name, slug: club.slug });
  expect(profile.squad.formation).toEqual({ def: expect.any(Number), mid: expect.any(Number), fwd: expect.any(Number) });
  expect(Array.isArray(profile.squad.slots)).toBe(true);
  expect(Array.isArray(profile.seasonStats.players)).toBe(true);
  expect(Array.isArray(profile.participations)).toBe(true);
  expect(Array.isArray(profile.players)).toBe(true);
  expect(profile).toHaveProperty('stadium');

  const pageResponse = await page.goto(`/klub/${encodeURIComponent(club.slug)}`);
  expect(pageResponse?.status()).toBe(200);
  await expect(page.locator('main h1')).toHaveText(club.name);
  const missingResponse = await page.goto('/klub/e2e-nepostojeci-klub');
  expect(missingResponse?.status()).toBe(404);
  await expect(page.locator('main h1')).toBeVisible();
});
