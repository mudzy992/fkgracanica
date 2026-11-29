import { defineConfig, devices } from '@playwright/test';

const port = Number(process.env.NEXT_E2E_PORT ?? 4175);
const executablePath = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH;

export default defineConfig({
  testDir: './e2e',
  timeout: 30_000,
  expect: { timeout: 10_000 },
  fullyParallel: false,
  workers: 1,
  reporter: 'list',
  use: {
    ...devices['Desktop Chrome'],
    baseURL: `http://127.0.0.1:${port}`,
    reducedMotion: 'reduce',
    launchOptions: {
      executablePath: executablePath || undefined,
      args: executablePath ? ['--in-process-gpu', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] : [],
    },
  },
  projects: [
    { name: 'desktop', use: { viewport: { width: 1365, height: 900 } } },
    { name: 'mobile', use: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true } },
  ],
  webServer: {
    command: `PORT=${port} HOSTNAME=127.0.0.1 node .next/standalone/frontend-next/server.js`,
    url: `http://127.0.0.1:${port}/o-klubu`,
    timeout: 60_000,
    reuseExistingServer: !process.env.CI,
  },
});
