import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: '.',
  testMatch: 'browser-api.spec.ts',
  retries: 0,
  workers: 1,
  reporter: 'line',
  timeout: 240_000,
  use: { headless: true, viewport: { width: 1280, height: 800 } },
});
