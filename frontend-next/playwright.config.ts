import { defineConfig, devices } from '@playwright/test';

const port = Number(process.env.NEXT_E2E_PORT ?? 4175);
const externalBaseUrl = process.env.E2E_BASE_URL?.trim();
const baseURL = externalBaseUrl || `http://127.0.0.1:${port}`;
const premiumPort = Number(process.env.E2E_PREMIUM_PORT ?? 4176);
const premiumBaseURL = process.env.E2E_PREMIUM_BASE_URL?.trim() || `http://127.0.0.1:${premiumPort}`;
const executablePath = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH;

export default defineConfig({
  testDir: './e2e',
  globalSetup: './e2e/global-setup.ts',
  timeout: 45_000,
  expect: { timeout: 12_000 },
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  reporter: [
    ['line'],
    ['html', { outputFolder: 'playwright-report', open: 'never' }],
    ['json', { outputFile: 'playwright-report/results.json' }],
  ],
  use: {
    ...devices['Desktop Chrome'],
    baseURL,
    reducedMotion: 'reduce',
    // Targeted diagnostic runs preserve real traces for every attempt; full
    // runs retain the usual first-retry policy to avoid oversized reports.
    trace: process.env.E2E_SPEC ? 'on' : 'on-first-retry',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
    launchOptions: {
      executablePath: executablePath || undefined,
      args: executablePath
        ? ['--in-process-gpu', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']
        : [],
    },
  },
  projects: [
    {
      // Keep the audited updater's desktop project identity for full-run evidence.
      name: 'desktop',
      testIgnore: /language\.spec\.ts/,
      use: { viewport: { width: 1280, height: 800 } },
    },
    {
      name: 'mobile',
      testMatch: /(public-flows|responsive-a11y|premium-isolation)\.spec\.ts/,
      use: { viewport: { width: 375, height: 812 }, isMobile: true, hasTouch: true },
    },
    {
      name: 'desktop-premium-on',
      testMatch: /(language|premium-isolation)\.spec\.ts/,
      use: { baseURL: premiumBaseURL, viewport: { width: 1280, height: 800 } },
    },
    {
      name: 'mobile-premium-on',
      testMatch: /(language|premium-isolation)\.spec\.ts/,
      use: { baseURL: premiumBaseURL, viewport: { width: 375, height: 812 }, isMobile: true, hasTouch: true },
    },
  ],
  ...(externalBaseUrl
    ? {}
    : {
        webServer: [
          {
            command: `PORT=${port} HOSTNAME=127.0.0.1 node .next/standalone/frontend-next/server.js`,
            url: `http://127.0.0.1:${port}/o-klubu`,
            timeout: 60_000,
            reuseExistingServer: !process.env.CI,
          },
          {
            command: `PORT=${premiumPort} HOSTNAME=127.0.0.1 FEATURE_PREMIUM_MODULES=true node .next/standalone/frontend-next/server.js`,
            url: `http://127.0.0.1:${premiumPort}/premium`,
            timeout: 60_000,
            reuseExistingServer: !process.env.CI,
          },
        ],
      }),
});
