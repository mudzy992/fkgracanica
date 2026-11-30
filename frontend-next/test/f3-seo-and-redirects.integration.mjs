import assert from 'node:assert/strict';
import http from 'node:http';
import { spawn } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));

function startMockBackend() {
  let robotsIndex = 'true';
  const server = http.createServer((req, res) => {
    const pathname = new URL(req.url ?? '/', 'http://127.0.0.1').pathname;
    res.setHeader('Content-Type', 'application/json');

    if (pathname === '/api/v1/settings/public') {
      res.end(JSON.stringify({
        'club.name': 'FK Gračanica',
        'seo.robotsIndex': robotsIndex,
      }));
      return;
    }
    if (pathname === '/api/v1/cms/pages/home') {
      res.end(JSON.stringify({
        id: 'home-1',
        slug: 'home',
        title: 'FK Gračanica — Početna',
        seoTitle: 'FK Gračanica — Zvanična stranica',
        seoDesc: 'Vijesti, utakmice i liga FK Gračanica.',
        sections: [{ id: 's1', widgetType: 'hero', sortOrder: 1, enabled: true, config: { title: 'FK Gračanica' } }],
      }));
      return;
    }
    if (pathname === '/api/v1/cms/pages') {
      res.end(JSON.stringify([
        { id: 'p-home', slug: 'home', title: 'Home', status: 'PUBLISHED', updatedAt: '2026-11-29T10:00:00.000Z' },
        { id: 'p-1', slug: 'ok-stranica', title: 'Info', status: 'PUBLISHED', updatedAt: '2026-11-29T10:00:00.000Z' },
        { id: 'p-draft', slug: 'draft-stranica', title: 'Draft', status: 'DRAFT', updatedAt: '2026-11-29T10:00:00.000Z' },
      ]));
      return;
    }
    if (pathname === '/api/v1/news/published') {
      res.end(JSON.stringify([
        {
          id: 'n-1',
          slug: 'ok-vijest',
          title: 'Pobjeda u derbiju',
          excerpt: 'FK Gračanica slavio rezultatom 3:0.',
          updatedAt: '2026-11-29T10:00:00.000Z',
          publishedAt: '2026-11-29T10:00:00.000Z',
        },
      ]));
      return;
    }
    if (pathname === '/api/v1/news/slug/ok-vijest') {
      res.end(JSON.stringify({
        id: 'n-1',
        slug: 'ok-vijest',
        title: 'Pobjeda u derbiju',
        seoTitle: 'Pobjeda u derbiju — FK Gračanica',
        seoDesc: 'FK Gračanica slavio rezultatom 3:0.',
        content: '<p>Izvještaj s utakmice.</p>',
        coverPath: 'originals/derbi.jpg',
        publishedAt: '2026-11-29T10:00:00.000Z',
      }));
      return;
    }
    if (pathname === '/api/v1/gallery') {
      res.end(JSON.stringify([
        { id: 'g-1', slug: 'ok-album', title: 'Album derbija', updatedAt: '2026-11-29T10:00:00.000Z', photos: [] },
      ]));
      return;
    }
    if (pathname === '/api/v1/gallery/slug/ok-album') {
      res.end(JSON.stringify({ id: 'g-1', slug: 'ok-album', title: 'Album derbija', description: 'Fotografije', photos: [] }));
      return;
    }
    if (pathname === '/api/v1/clubs/own') {
      res.end(JSON.stringify({ id: 'c1', name: 'FK Gračanica', slug: 'fk-gracanica' }));
      return;
    }
    if (pathname === '/api/v1/clubs/slug/fk-gracanica') {
      res.end(JSON.stringify({ id: 'c1', name: 'FK Gračanica', slug: 'fk-gracanica', city: 'Gračanica' }));
      return;
    }
    if (pathname === '/api/v1/players') {
      res.end(JSON.stringify([
        { id: 'p-ok', firstName: 'Amar', lastName: 'Karić', updatedAt: '2026-11-29T10:00:00.000Z' },
      ]));
      return;
    }
    if (pathname === '/api/v1/players/p-ok') {
      res.end(JSON.stringify({ id: 'p-ok', firstName: 'Amar', lastName: 'Karić', bio: 'Napadač' }));
      return;
    }
    if (pathname.startsWith('/api/v1/cms/menus') || pathname.startsWith('/api/v1/settings/module-flags')) {
      res.end(JSON.stringify({}));
      return;
    }
    res.statusCode = 404;
    res.end(JSON.stringify({ message: 'Not found' }));
  });

  return new Promise((resolve) => {
    server.listen(0, '127.0.0.1', () =>
      resolve({
        server,
        port: server.address().port,
        setRobotsIndex: (v) => { robotsIndex = v; },
      }),
    );
  });
}

async function waitForHealth(port) {
  const deadline = Date.now() + 20_000;
  while (Date.now() < deadline) {
    try {
      const res = await fetch(`http://127.0.0.1:${port}/api/health`);
      if (res.ok) return;
    } catch { /* wait */ }
    await new Promise((r) => setTimeout(r, 150));
  }
  throw new Error('Next standalone server failed to start');
}

const { server: backend, port: backendPort, setRobotsIndex } = await startMockBackend();
const nextPort = 3426;
const origin = `http://127.0.0.1:${nextPort}`;
const serverJs = join(ROOT, '.next/standalone/frontend-next/server.js');
const child = spawn(process.execPath, [serverJs], {
  cwd: join(ROOT, '.next/standalone/frontend-next'),
  env: {
    ...process.env,
    PORT: String(nextPort),
    HOSTNAME: '127.0.0.1',
    NODE_ENV: 'production',
    INTERNAL_API_URL: `http://127.0.0.1:${backendPort}/api/v1`,
    NEXT_PUBLIC_SITE_URL: origin,
  },
  stdio: 'pipe',
});

try {
  await waitForHealth(nextPort);

  // 1. 301 Redirects for changed legacy URLs (zero 404s)
  for (const [oldPath, expectedDest] of [
    ['/hall-of-fame', '/o-klubu'],
    ['/admin/login', '/prijava'],
    ['/admin/news/abc/edit', '/admin/vijesti/abc/uredi'],
  ]) {
    const res = await fetch(`${origin}${oldPath}`, { redirect: 'manual' });
    assert.equal(res.status, 301, `Expected HTTP 301 for ${oldPath}, got ${res.status}`);
    assert.equal(res.headers.get('location'), expectedDest);
  }
  const hallDest = await fetch(`${origin}/o-klubu`);
  assert.equal(hallDest.status, 200);

  // 2. /sitemap.xml
  const sitemapRes = await fetch(`${origin}/sitemap.xml`);
  assert.equal(sitemapRes.status, 200, `Expected 200 for /sitemap.xml, got ${sitemapRes.status}`);
  assert.match(sitemapRes.headers.get('content-type') ?? '', /xml/i);
  const sitemapXml = await sitemapRes.text();
  assert.match(sitemapXml, /<urlset/);
  assert.match(sitemapXml, /\/o-klubu<\/loc>/);
  assert.match(sitemapXml, /\/vijesti\/ok-vijest<\/loc>/);
  assert.match(sitemapXml, /\/galerija\/ok-album<\/loc>/);
  assert.match(sitemapXml, /\/igrac\/p-ok<\/loc>/);
  assert.match(sitemapXml, /\/p\/ok-stranica<\/loc>/);
  assert.doesNotMatch(sitemapXml, /\/hall-of-fame<\/loc>/);
  assert.doesNotMatch(sitemapXml, /\/prijava<\/loc>/);
  assert.doesNotMatch(sitemapXml, /\/draft-stranica<\/loc>/);
  assert.doesNotMatch(sitemapXml, /\/admin/);

  // 3. /robots.txt (indexable & noindex setting parity with backend /seo)
  const robotsRes = await fetch(`${origin}/robots.txt`);
  assert.equal(robotsRes.status, 200, `Expected 200 for /robots.txt, got ${robotsRes.status}`);
  const robotsText = await robotsRes.text();
  assert.match(robotsText, /User-Agent:\s*\*/i);
  assert.match(robotsText, /Disallow:\s*\/admin\//i);
  assert.match(robotsText, /Disallow:\s*\/api\//i);
  assert.match(robotsText, /Sitemap:\s*http:\/\/127\.0\.0\.1:3426\/sitemap\.xml/i);

  setRobotsIndex('false');
  const blockedRobots = await (await fetch(`${origin}/robots.txt`)).text();
  assert.match(blockedRobots, /Disallow:\s*\/\s*$/m);
  setRobotsIndex('true');

  // 4. Homepage SportsOrganization JSON-LD + canonical + OG + Twitter
  const homeHtml = await (await fetch(`${origin}/`)).text();
  assert.match(homeHtml, /<script type="application\/ld\+json">[^<]*"@type":"SportsOrganization"/);
  assert.match(homeHtml, /<link rel="canonical" href="http:\/\/127\.0\.0\.1:3426\/?"/);
  assert.match(homeHtml, /property="og:title"/);
  assert.match(homeHtml, /name="twitter:card"/);

  // 5. Article JSON-LD + canonical + OG + Twitter on /vijesti/[slug]
  const newsHtml = await (await fetch(`${origin}/vijesti/ok-vijest`)).text();
  assert.match(newsHtml, /<script type="application\/ld\+json">[^<]*"@type":"Article"/);
  assert.match(newsHtml, /<link rel="canonical" href="http:\/\/127\.0\.0\.1:3426\/vijesti\/ok-vijest"/);
  assert.match(newsHtml, /property="og:title"/);
  assert.match(newsHtml, /name="twitter:card"/);

  // 6. Canonical + OG + Twitter across key static & dynamic public pages
  for (const [path, canonicalTail] of [
    ['/o-klubu', '/o-klubu'],
    ['/tim', '/tim'],
    ['/liga', '/liga'],
    ['/clanstvo', '/clanstvo'],
    ['/ulaznice', '/ulaznice'],
    ['/galerija/ok-album', '/galerija/ok-album'],
    ['/klub/fk-gracanica', '/klub/fk-gracanica'],
    ['/igrac/p-ok', '/igrac/p-ok'],
  ]) {
    const html = await (await fetch(`${origin}${path}`)).text();
    assert.match(html, new RegExp(`<link rel="canonical" href="[^"]*${canonicalTail}"`), `Missing canonical on ${path}`);
    assert.match(html, /property="og:title"/, `Missing og:title on ${path}`);
    assert.match(html, /name="twitter:card"/, `Missing twitter:card on ${path}`);
  }

  console.log('F3-3 SEO, JSON-LD, sitemap.xml, robots.txt & 301 redirect parity integration passed.');
} finally {
  child.kill('SIGTERM');
  backend.close();
}
