import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { cp, mkdir } from 'node:fs/promises';
import http from 'node:http';
import net from 'node:net';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const projectDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const standaloneDir = path.join(projectDir, '.next/standalone/frontend-next');
await mkdir(path.join(standaloneDir, '.next'), { recursive: true });
await cp(path.join(projectDir, '.next/static'), path.join(standaloneDir, '.next/static'), { recursive: true, force: true });
await cp(path.join(projectDir, 'public'), path.join(standaloneDir, 'public'), { recursive: true, force: true });

async function freePort() {
  const server = net.createServer();
  await new Promise((resolve, reject) => { server.once('error', reject); server.listen(0, '127.0.0.1', resolve); });
  const { port } = server.address();
  await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
  return port;
}
const backendPort = await freePort();
const nextPort = await freePort();

const page = {
  id: 'cms-home', slug: 'home', title: 'Pocetna iz CMS-a', seoTitle: 'CMS naslov za SEO', seoDesc: 'CMS SEO opis',
  sections: [
    { id: 'hero-1', widgetType: 'hero', sortOrder: 1, enabled: true, config: { title: 'Dobro došli u Gračanicu', subtitle: 'Stvarni CMS hero', buttons: [{ label: 'Vijesti', url: '/vijesti' }] } },
    { id: 'html-1', widgetType: 'rich-text', sortOrder: 2, enabled: true, config: { html: '<h2>Siguran CMS tekst</h2><p>Tekst <strong>ostaje formatiran</strong>.</p><script>window.cmsInjected = true</script><a href="javascript:alert(1)">opasan link</a>' } },
    { id: 'news-1', widgetType: 'news-feed', sortOrder: 3, enabled: true, config: { title: 'Novosti', limit: 3 } },
    { id: 'gallery-1', widgetType: 'gallery', sortOrder: 4, enabled: true, config: { title: 'Odabrani album', mode: 'single', galleryId: 'album-1', limit: 1 } },
    { id: 'sponsors-1', widgetType: 'sponsors', sortOrder: 5, enabled: true, config: { title: 'Skriveni partneri' } },
    { id: 'disabled-1', widgetType: 'custom-html', sortOrder: 6, enabled: false, config: { html: '<p>Isključena sekcija</p>' } },
    { id: 'unsupported-1', widgetType: 'unregistered-widget', sortOrder: 7, enabled: true, config: { title: 'Ne smije prikazati config' } },
  ],
};

const backend = http.createServer((request, response) => {
  response.setHeader('content-type', 'application/json');
  const pathname = new URL(request.url, `http://127.0.0.1:${backendPort}`).pathname;
  if (pathname === '/api/v1/cms/pages/home') return response.end(JSON.stringify(page));
  if (pathname === '/api/v1/settings/module-flags') return response.end(JSON.stringify({ 'modules.gallery': 'true', 'modules.sponsors': 'false', 'modules.news': 'true' }));
  if (pathname === '/api/v1/news/published') return response.end(JSON.stringify([{ id: 'news-1', slug: 'testna-vijest', title: 'Naslov stvarne vijesti', excerpt: 'Sažetak', publishedAt: '2026-01-01T12:00:00Z' }]));
  if (pathname === '/api/v1/gallery') return response.end(JSON.stringify([{ id: 'album-1', slug: 'hero-album', title: 'Album naslov', photos: [] }]));
  if (pathname === '/api/v1/gallery/slug/hero-album') return response.end(JSON.stringify({ id: 'album-1', slug: 'hero-album', title: 'Album naslov', photos: [{ id: 'photo-1', path: 'originals/kapiten.webp', caption: 'Kapiten' }] }));
  response.statusCode = 404;
  response.end(JSON.stringify({ message: 'not found' }));
});
await new Promise((resolve) => backend.listen(backendPort, '127.0.0.1', resolve));

const server = spawn(process.execPath, ['server.js'], {
  cwd: standaloneDir,
  env: { ...process.env, PORT: String(nextPort), HOSTNAME: '127.0.0.1', NODE_ENV: 'production', INTERNAL_API_URL: `http://127.0.0.1:${backendPort}/api/v1` },
  stdio: 'ignore',
});
const base = `http://127.0.0.1:${nextPort}`;

try {
  let ready = false;
  for (let attempt = 0; attempt < 60; attempt += 1) {
    if (server.exitCode !== null) throw new Error(`Next standalone exited with code ${server.exitCode}`);
    try {
      const response = await fetch(`${base}/`);
      if (response.status === 200) { ready = true; break; }
    } catch { /* server is starting */ }
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  assert.ok(ready, 'Next standalone did not become ready');
  const response = await fetch(`${base}/`);
  const html = await response.text();
  assert.match(html, /<html lang="bs"/);
  assert.match(html, /Dobro došli u Gračanicu/);
  assert.match(html, /Naslov stvarne vijesti/);
  assert.match(html, /Kapiten/);
  assert.match(html, /Otvori fotografiju 1: Kapiten/);
  assert.match(html, /Siguran CMS tekst/);
  assert.match(html, /ostaje formatiran/);
  assert.match(html, /<title>CMS naslov za SEO<\/title>/);
  assert.match(html, /name="description" content="CMS SEO opis"/);
  assert.doesNotMatch(html, /cmsInjected|javascript:alert/);
  assert.doesNotMatch(html, /Skriveni partneri|Isključena sekcija|Ne smije prikazati config/);
  console.log('Next CMS SSR smoke: widgets, module flags, SEO content and sanitized rich text — OK');
} finally {
  server.kill('SIGTERM');
  backend.close();
  await new Promise((resolve) => {
    if (server.exitCode !== null) return resolve();
    server.once('exit', resolve);
    setTimeout(() => { server.kill('SIGKILL'); resolve(); }, 3000).unref();
  });
}
