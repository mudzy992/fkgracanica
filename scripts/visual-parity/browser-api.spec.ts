import { test, expect, type Page } from '@playwright/test';
import { appendFileSync } from 'node:fs';

test('count browser API requests for cold loads and navigation', async ({ browser }) => {
  const results: Record<string, Record<string, Record<string, number>>> = {};
  const summary = (text: string) => {
    console.log(text);
    if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, `${text}\n`);
  };
  const counts = (page: Page, kind: string) => {
    const current: Record<string, number> = {};
    const handler = (request: { url(): string; method(): string }) => {
      const path = new URL(request.url()).pathname;
      let endpoint: string | undefined;
      if (path.startsWith('/backend/api/v1/')) endpoint = path.slice('/backend'.length);
      if (kind === 'Next' && path.startsWith('/api/backend/')) endpoint = `/api/v1/${path.slice('/api/backend/'.length)}`;
      if (endpoint) {
        const key = `${request.method()} ${endpoint}`;
        current[key] = (current[key] ?? 0) + 1;
      }
    };
    page.on('request', handler);
    return { current, reset: () => { for (const key of Object.keys(current)) delete current[key]; } };
  };
  let failure: unknown;
  try {
    for (const [kind, origin] of [['Vite', 'http://127.0.0.1:4177'], ['Next', 'http://127.0.0.1:4175']]) {
      results[kind] = {};
      for (const route of ['/', '/vijesti']) {
        const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
        const page = await context.newPage();
        const observed = counts(page, kind);
        try {
          const response = await page.goto(origin + route, { waitUntil: 'networkidle', timeout: 60_000 });
          expect(response?.status(), `${kind} ${route} HTTP`).toBeLessThan(400);
          results[kind][route] = { ...observed.current };
          if (route === '/') {
            observed.reset();
            await page.locator('a[href="/vijesti"]:visible').first().click({ timeout: 15_000 });
            await page.waitForURL('**/vijesti', { timeout: 15_000 });
            await page.waitForLoadState('networkidle', { timeout: 60_000 });
            results[kind]['/ → /vijesti'] = { ...observed.current };
          }
        } finally { await context.close(); }
      }
    }
  } catch (error) { failure = error; }
  const lines = ['### Browser API zahtjevi', '', 'Hladan browser kontekst za oba učitavanja; navigacija je / → /vijesti u istom kontekstu. Broje se samo browser zahtjevi, ne SSR/BFF upstream.', '', '| Stranica | Endpoint | Vite | Next |', '|---|---|---:|---:|'];
  for (const route of ['/', '/vijesti', '/ → /vijesti']) {
    const vite = results.Vite?.[route], next = results.Next?.[route];
    const keys = [...new Set([...Object.keys(vite ?? {}), ...Object.keys(next ?? {})])].sort();
    if (!keys.length) lines.push(`| ${route} | — | ${vite ? '0' : 'N/A'} | ${next ? '0' : 'N/A'} |`);
    for (const key of keys) lines.push(`| ${route} | ${key} | ${vite ? vite[key] ?? 0 : 'N/A'} | ${next ? next[key] ?? 0 : 'N/A'} |`);
  }
  if (failure) lines.push('', 'Greška:', '```', failure instanceof Error ? failure.stack ?? failure.message : String(failure), '```');
  const report = lines.join('\n');
  summary(report);
  // GitHub check annotations keep the exact table accessible when Actions logs
  // or artifact storage cannot be downloaded from the sandbox.
  console.log(`::notice title=Browser API JSON::${Buffer.from(JSON.stringify({ results, error: failure instanceof Error ? failure.stack : failure ?? null })).toString('base64')}`);
  if (failure) throw failure;
});
