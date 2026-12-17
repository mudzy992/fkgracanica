import { chromium, type FullConfig } from '@playwright/test';
import { mkdtemp, chmod, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { ROLE_USERS, loginViaUi, type E2eRoleKey } from './helpers/e2e-env';

export default async function setup(config: FullConfig) {
  const dir = await mkdtemp(path.join(os.tmpdir(), 'fkg-e2e-auth-'));
  await chmod(dir, 0o700);
  process.env.E2E_ROLE_STATES = dir;
  const baseURL = config.projects.find(project => project.name === 'desktop')?.use.baseURL;
  if (typeof baseURL !== 'string') throw new Error('Desktop E2E base URL required');
  const executablePath = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH;
  let browser;
  try {
    browser = await chromium.launch({ executablePath: executablePath || undefined });
    for (const role of Object.keys(ROLE_USERS) as E2eRoleKey[]) {
      const context = await browser.newContext({baseURL});
      try {
        const page = await context.newPage();
        await loginViaUi(page, role);
        const file = path.join(dir, `${role}.json`);
        const state = await context.storageState();
        // Only the isolated stack issues 60-minute access JWTs. The application
        // cookie normally expires after 15 minutes; align this test snapshot to
        // its signed JWT expiry so copies do not race a single-use refresh token.
        const access = state.cookies.find(cookie => cookie.name === 'fk_access_token');
        if (!access) throw new Error(`No access cookie for role ${role}`);
        const payload = JSON.parse(Buffer.from(access.value.split('.')[1], 'base64url').toString('utf8')) as {exp?: number};
        if (!payload.exp || payload.exp - Date.now() / 1000 < 45 * 60) throw new Error('E2E access JWT must be valid at least 45 minutes');
        access.expires = payload.exp - 1;
        await writeFile(file, JSON.stringify(state), {mode:0o600});
        await chmod(file, 0o600);
      } finally { await context.close(); }
    }
  } catch (error) {
    await rm(dir, {recursive:true, force:true});
    throw error;
  } finally { await browser?.close(); }
  // The isolated backend has a shared 10/minute login limit. Reserve a fresh
  // window for the explicit login/logout tests; do not mask 429s or retry them.
  await new Promise(resolve => setTimeout(resolve, 61_000));
  // Role states contain credentials: outside reports/workspace, private perms,
  // and removed even when tests fail. Never upload them as artifacts.
  return async () => { await rm(dir, {recursive:true, force:true}); };
}
