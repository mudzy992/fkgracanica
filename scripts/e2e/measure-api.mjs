import { chromium } from '@playwright/test';
import { appendFileSync } from 'node:fs';
const counter = 'http://127.0.0.1:3100';
const variants = [['Vite', 'http://127.0.0.1:4177'], ['Next', 'http://127.0.0.1:4175']];
const results = {};
const errors = [];
const browser = await chromium.launch({ headless: true });
async function reset() { const r = await fetch(`${counter}/__counter/reset`, {method:'POST'}); if (!r.ok) throw Error('counter reset failed'); }
async function read() { const r = await fetch(`${counter}/__counter/results`); if (!r.ok) throw Error('counter read failed'); return r.json(); }
try {
  for (const [name, origin] of variants) {
    results[name] = {};
    for (const route of ['/', '/vijesti']) {
      const context = await browser.newContext();
      const page = await context.newPage();
      try {
        await reset();
        const response = await page.goto(origin + route, { waitUntil:'networkidle', timeout:60000 });
        if (!response || response.status() >= 400) throw Error(`${route}: HTTP ${response?.status()}`);
        results[name][route] = await read();
        if (route === '/') {
          await reset();
          await page.locator('a[href="/vijesti"]').first().click({ timeout:15000 });
          await page.waitForURL('**/vijesti');
          await page.waitForLoadState('networkidle', { timeout:60000 });
          results[name]['/ → /vijesti'] = await read();
        }
      } catch (error) { errors.push(`${name} ${route}: ${error.message}`); }
      finally { await context.close(); }
    }
  }
} finally { await browser.close(); }
let output = '### API zahtjevi na granici backenda\n\nHladni browser kontekst za svaku stranicu; navigacija je od / do /vijesti u istom kontekstu. Broje se backend zahtjevi, uključujući SSR/BFF; query string je grupisan po putanji. Next server cache nije resetovan između mjerenja.\n\n| Stranica | Endpoint | Vite | Next |\n|---|---|---:|---:|\n';
for (const route of ['/', '/vijesti', '/ → /vijesti']) {
  const vite = results.Vite?.[route], next = results.Next?.[route];
  const keys = [...new Set([...Object.keys(vite ?? {}), ...Object.keys(next ?? {})])].sort();
  if (!keys.length) output += `| ${route} | — | ${vite ? '0' : 'N/A'} | ${next ? '0' : 'N/A'} |\n`;
  for (const key of keys) output += `| ${route} | ${key} | ${vite ? vite[key] ?? 0 : 'N/A'} | ${next ? next[key] ?? 0 : 'N/A'} |\n`;
}
if (errors.length) output += `\nNeuspjela mjerenja: ${errors.join('; ')}\n`;
console.log(output);
if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, output);
if (errors.length) process.exitCode = 1;
