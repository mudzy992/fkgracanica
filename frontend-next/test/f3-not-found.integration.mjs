import assert from 'node:assert/strict';
import http from 'node:http';
import { spawn } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));

let appReleaseAvailable = false;
function startMockBackend() {
  const server = http.createServer((req, res) => {
    const url = req.url ?? '/';
    res.setHeader('Content-Type', 'application/json');

    if (url.startsWith('/api/v1/settings/public') || url.startsWith('/api/v1/cms/menus')) {
      res.end(JSON.stringify({}));
      return;
    }
    if (url === '/api/v1/matches/m-ok') {
      res.end(JSON.stringify({
        id: 'm-ok',
        status: 'FINISHED',
        homeScore: 2,
        awayScore: 1,
        scheduledAt: '2026-11-29T14:00:00.000Z',
        homeClub: { id: 'c1', name: 'FK Gračanica', slug: 'fk-gracanica' },
        awayClub: { id: 'c2', name: 'NK Bratstvo', slug: 'nk-bratstvo' },
        events: [],
        liveComments: [],
        lineup: [],
      }));
      return;
    }
    if (url === '/api/v1/statistics/matches/m-ok/overview') {
      res.end(JSON.stringify({ team: { home: {}, away: {} }, players: { home: [], away: [] } }));
      return;
    }
    if (url === '/api/v1/clubs/own') {
      res.end(JSON.stringify({ id: 'c1', name: 'FK Gračanica', crestPath: 'originals/crest.png' }));
      return;
    }
    if (url === '/api/v1/hall-of-fame') { res.end(JSON.stringify([])); return; }
    if (url === '/api/v1/public/showcase') { res.end(JSON.stringify({ modeOn: false, overallPercent: 42, club: { name: 'FK Primjer', tagline: 'Naš klub', crestUrl: '', email: '', phone: '', address: '', launchNote: '' }, modules: [], sections: [{ id: 'surfaces', title: 'Površine platforme', body: 'Tri površine', moduleIds: [] }, { id: 'fan', title: 'Put navijača', body: 'Priča navijača', moduleIds: [] }, { id: 'identity', title: 'Identitet kluba', body: 'Detalji identiteta', moduleIds: [] }, { id: 'mobile', title: 'Mobilna platforma', body: 'Telefon', moduleIds: [] }], roles: [{ id: 'admin', title: 'Administrator', who: 'Osoblje', tasks: [], home: [] }] })); return; }
    if (url.startsWith('/api/v1/newsletter/unsubscribe?')) { const token = new URL(url, 'http://localhost').searchParams.get('token'); res.statusCode = token === 'valid-secret-token' ? 200 : 404; res.end('{}'); return; }
    if (url === '/api/v1/public/app-releases/android/latest') { if (!appReleaseAvailable) { res.statusCode = 404; res.end('{}'); } else res.end(JSON.stringify({ version: '1.2.3', apkSizeBytes: 2097152, releaseNotes: 'Sigurno izdanje' })); return; }
    if (url.startsWith('/api/v1/search?')) { const params = new URL(url, 'http://localhost').searchParams; res.end(JSON.stringify(params.get('q') === 'test' ? { news: [{ id: 'n', slug: 'vijest', title: 'Naslov' }], clubs: [{ id: 'c', name: 'Klub bez sluga' }], facets: { news: 3, clubs: 1 }, meta: { totalPages: 3 } } : { news: [], players: [], matches: [] })); return; }
    if (url === '/api/v1/trophies') { res.end(JSON.stringify([{ id: 't1', name: 'Kup', year: 2001, competition: 'Kup', description: '<p>Trofejna priča</p><script>alert(42)</script><img src=x onerror=alert(43)><a href="javascript:alert(44)">Link</a>', featured: true }, { id: 't2', name: 'Liga', year: 2005, competition: 'Liga' }])); return; }
    if (url === '/api/v1/sponsors') { res.end(JSON.stringify([{ id: 's0', name: 'Glavni', tier: 'GENERAL', url: 'https://example.org' }, { id: 's1', name: 'Primjer', tier: 'GOLD', url: 'javascript:alert(1)' }, { id: 's2', name: 'Partner', tier: 'PARTNER' }])); return; }
    if (url === '/api/v1/club-timeline') {
      res.end(JSON.stringify([{ id: 'era2', year: 2000, title: 'Druga era' }, { id: 'era1', year: 1950, title: 'Prva era', description: '<p>Povijest</p><script>alert(42)</script><img src=x onerror=alert(43)><a href="javascript:alert(44)">Više</a>' }]));
      return;
    }
    if (url === '/api/v1/news/published') {
      res.end(JSON.stringify([]));
      return;
    }
    // Mirror the real public backend route and its { club, ... } envelope.
    if (url === '/api/v1/clubs/public/fk-gracanica') {
      res.end(JSON.stringify({ club: { id: 'c1', name: 'FK Gračanica', slug: 'fk-gracanica', city: 'Gračanica' }, squad: {}, players: [] }));
      return;
    }
    // Nest returns an empty 200 body when findUnique returns null.
    if (url === '/api/v1/players/nepostojeci-igrac/public' || url === '/api/v1/players/nepostojeci-igrac') { res.end(''); return; }
    if (url === '/api/v1/players/p-ok') {
      res.end(JSON.stringify({ id: 'p-ok', firstName: 'Amar', lastName: 'Karić', number: 9, position: 'FW' }));
      return;
    }
    if (url === '/api/v1/news/slug/ok-vijest') {
      res.end(JSON.stringify({
        id: 'n-ok',
        slug: 'ok-vijest',
        title: 'Testna vijest',
        content: '<p>Sadržaj vijesti</p>',
        publishedAt: '2026-11-29T10:00:00.000Z',
      }));
      return;
    }
    if (url === '/api/v1/cms/pages/ok-stranica') {
      res.end(JSON.stringify({
        id: 'page-ok',
        slug: 'ok-stranica',
        title: 'Testna CMS stranica',
        sections: [],
      }));
      return;
    }
    if (url === '/api/v1/gallery?status=PUBLISHED') {
      res.end(JSON.stringify([{ id: 'g1', slug: 'album-jedan', title: 'Album jedan', photos: [{ id: 'p1', path: 'originals/test.jpg' }, { id: 'p2', path: 'originals/test2.jpg' }] }, { id: 'g2', slug: 'album-dva', title: 'Album dva', photos: [] }]));
      return;
    }
    if (url === '/api/v1/gallery/slug/ok-album') {
      res.end(JSON.stringify({
        id: 'gal-ok',
        slug: 'ok-album',
        title: 'Testni album',
        description: '<p>Siguran opis</p><script>alert(1)</script>',
        photos: [{ id: 'photo-1', path: 'originals/test.jpg', caption: 'Testna slika' }],
      }));
      return;
    }
    res.statusCode = 404;
    res.end(JSON.stringify({ statusCode: 404, message: 'Not found' }));
  });

  return new Promise((resolve) => {
    server.listen(0, '127.0.0.1', () => resolve({ server, port: server.address().port }));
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

const { server: backend, port: backendPort } = await startMockBackend();
const nextPort = 3424;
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

const DYNAMIC_ROUTES = [
  { name: '/utakmice/[id]', missing: '/utakmice/nepostojeca-utakmica', missingEn: 'Match not found', ok: '/utakmice/m-ok', okMatch: /FK Gračanica/ },
  { name: '/klub/[slug]', missing: '/klub/nepostojeci-klub', missingEn: 'Club not found', ok: '/klub/fk-gracanica', okMatch: /FK Gračanica/ },
  { name: '/igrac/[id]', missing: '/igrac/nepostojeci-igrac', missingEn: 'Player not found', ok: '/igrac/p-ok', okMatch: /Amar Karić/ },
  { name: '/vijesti/[slug]', missing: '/vijesti/nepostojeca-vijest', ok: '/vijesti/ok-vijest', okMatch: /Testna vijest/ },
  { name: '/p/[slug]', missing: '/p/nepostojeca-stranica', ok: '/p/ok-stranica', okMatch: /Testna CMS stranica/ },
  { name: '/live/[id]', missing: '/live/nepostojeci-live', missingEn: 'Match not found', ok: '/live/m-ok', okMatch: /FK Gračanica/ },
  { name: '/galerija/[slug]', missing: '/galerija/nepostojeci-album', ok: '/galerija/ok-album', okMatch: /Testni album/ },
];

try {
  await waitForHealth(nextPort);

  for (const route of DYNAMIC_ROUTES) {
    const missingRes = await fetch(`${origin}${route.missing}`);
    const missingHtml = await missingRes.text();
    assert.equal(
      missingRes.status,
      404,
      `Expected HTTP 404 (not soft-404 200) for missing ${route.name} (${route.missing}), got ${missingRes.status}`,
    );
    assert.match(missingHtml, /404|nije pronađen|not found/i);
    if (route.missingEn) {
      const english = await fetch(`${origin}${route.missing}`, { headers: { cookie: 'fk_lang=en' } });
      assert.equal(english.status, 404);
      const englishHtml = await english.text();
      assert.ok(englishHtml.includes(route.missingEn), `English 404 for ${route.name} should identify the missing resource`);
      if (route.name === '/live/[id]') assert.ok(englishHtml.includes('Back to league'));
    }

    const okRes = await fetch(`${origin}${route.ok}`);
    const okHtml = await okRes.text();
    assert.equal(okRes.status, 200, `Expected HTTP 200 for valid ${route.name} (${route.ok}), got ${okRes.status}`);
    assert.match(okHtml, route.okMatch);
    console.log(`PASS: ${route.name} -> 404 on missing, 200 on existing`);
  }

  const showcaseResponse = await fetch(`${origin}/platforma`);
  assert.equal(showcaseResponse.status, 200);
  const showcaseHtml = await showcaseResponse.text();
  assert.match(showcaseHtml, /FK Primjer/);
  assert.match(showcaseHtml, /U izradi/);
  assert.match(showcaseHtml, /Površine platforme/);
  assert.match(showcaseHtml, /Put navijača/);
  assert.match(showcaseHtml, /Identitet kluba/);
  assert.match(showcaseHtml, /Mobilna platforma/);
  assert.match(showcaseHtml, /Administrator/);
  assert.match(showcaseHtml, /Mapa isporuke/);
  assert.match(showcaseHtml, /Ostajemo u vezi/);
  assert.match(showcaseHtml, /id="showcase-message"/);
  assert.match(showcaseHtml, /id="showcase-newsletter-email"/);
  assert.match(showcaseHtml, /href="\/prijava"/);
  const invalidNewsletter = await (await fetch(`${origin}/newsletter/unsubscribe?token=invalid-secret-token`)).text();
  assert.match(invalidNewsletter, /Obrađujemo zahtjev/);
  assert.doesNotMatch(invalidNewsletter.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, ''), /invalid-secret-token/);
  assert.match(invalidNewsletter, /name="referrer" content="no-referrer"/);
  const validNewsletter = await (await fetch(`${origin}/newsletter/unsubscribe?token=valid-secret-token`)).text();
  assert.match(validNewsletter, /Obrađujemo zahtjev/);
  assert.doesNotMatch(validNewsletter.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, ''), /valid-secret-token/);
  const noRelease = await (await fetch(`${origin}/aplikacija`)).text();
  assert.match(noRelease, /Trenutno nema objavljene verzije aplikacije/);
  appReleaseAvailable = true;
  const appHtml = await (await fetch(`${origin}/aplikacija`)).text();
  assert.match(appHtml, /1\.2\.3/);
  assert.match(appHtml, /Instalacija/);
  assert.match(appHtml, /Google Play Protect/);
  assert.match(appHtml, /nepoznate aplikacije/);
  assert.match(appHtml, /2(?:<!-- -->)? MB/);
  assert.match(appHtml, /href="\/api\/backend\/public\/app-releases\/android\/latest\/download"/);
  const searchEmpty = await (await fetch(`${origin}/pretraga`)).text();
  assert.match(searchEmpty, /Unesite najmanje 2 karaktera/);
  const searchHtml = await (await fetch(`${origin}/pretraga?q=${encodeURIComponent('<img src=x onerror=alert(11)>')}`)).text();
  assert.match(searchHtml, /Nema rezultata/);
  assert.doesNotMatch(searchHtml.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, ''), /<img src=x onerror=alert\(11\)>/i);
  const searchResults = await (await fetch(`${origin}/pretraga?q=test`)).text();
  assert.match(searchResults, /Naslov/);
  assert.match(searchResults, /Klub bez sluga/);
  assert.match(searchResults, /type=news/);
  const searchFiltered = await (await fetch(`${origin}/pretraga?q=test&type=news&page=2`)).text();
  assert.match(searchFiltered, /Naslov/);
  assert.match(searchFiltered, /page=3/);
  assert.doesNotMatch(searchFiltered.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, ''), /Klub bez sluga/);
  const trophiesResponse = await fetch(`${origin}/trofeji`);
  assert.equal(trophiesResponse.status, 200);
  const trophiesHtml = await trophiesResponse.text();
  assert.match(trophiesHtml, /Trofeji i titule/);
  assert.match(trophiesHtml, /Takmičenja/);
  assert.match(trophiesHtml, /Kup/);
  assert.match(trophiesHtml, /Najveći uspjeh/);
  assert.match(trophiesHtml, /Ostali trofeji/);
  assert.match(trophiesHtml, /Trofejna priča/);
  assert.doesNotMatch(trophiesHtml, /<script>alert\(42\)<\/script>/);
  assert.doesNotMatch(trophiesHtml.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, ''), /onerror=|href="javascript:/i);
  const sponsorsResponse = await fetch(`${origin}/sponzori`);
  assert.equal(sponsorsResponse.status, 200);
  const sponsorsHtml = await sponsorsResponse.text();
  assert.match(sponsorsHtml, /Naši sponzori/);
  assert.match(sponsorsHtml, /Ukupno/);
  assert.match(sponsorsHtml, /Premium/);
  assert.match(sponsorsHtml, /Primjer/);
  assert.match(sponsorsHtml, /Glavni sponzor/);
  assert.match(sponsorsHtml, /href="https:\/\/example.org"/);
  assert.doesNotMatch(sponsorsHtml.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, ''), /href="javascript:/i);
  const storyResponse = await fetch(`${origin}/o-klubu`);
  assert.equal(storyResponse.status, 200);
  const storyHtml = await storyResponse.text();
  assert.match(storyHtml, /Od 1950\.(?:<!-- -->)? srce Gračanice\./);
  assert.match(storyHtml, /href="#story-film"/);
  assert.ok(storyHtml.indexOf('Prva era') < storyHtml.indexOf('Druga era'));
  assert.match(storyHtml, /crest/);
  assert.match(storyHtml, /Povijest/);
  const storyMarkup = storyHtml.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '');
  assert.doesNotMatch(storyMarkup, /onerror=|href="javascript:/i);
  assert.doesNotMatch(storyHtml, /<script>alert\(42\)<\/script>/);
  assert.match(storyHtml, /data-chapter-id="era1"/);
  assert.match(storyHtml, /Priča se nastavlja/);
  assert.match(storyHtml, /href="\/o-klubu\/kuca-slavnih"/);
  console.log('Club story cold open and sorted chapters SSR passed.');
  const detailResponse = await fetch(`${origin}/galerija/ok-album`);
  const detailHtml = await detailResponse.text();
  assert.match(detailHtml, /Testna slika/);
  assert.match(detailHtml, /Otvori: Testna slika/);
  assert.match(detailHtml, /Siguran opis/);
  assert.doesNotMatch(detailHtml, /<script>alert\(1\)<\/script>/);
  assert.match(detailHtml, /\/api\/backend\/uploads\/files\/medium\/test.webp/);

  const listResponse = await fetch(`${origin}/galerija`);
  assert.equal(listResponse.status, 200);
  const listHtml = await listResponse.text();
  assert.match(listHtml, /Fotografije s utakmica/);
  assert.match(listHtml, /href="\/galerija\/album-jedan"/);
  assert.match(listHtml, /\/api\/backend\/uploads\/files\/medium\/test.webp/);
  assert.match(listHtml, /Album dva/);
  assert.match(listHtml, /col-span-2 row-span-2/);
  assert.match(listHtml, /col-span-1 row-span-1/);
  console.log('Gallery list: hero, image, fallback and bento link SSR passed.');

  console.log('F3-1 dynamic routes real HTTP 404 check passed (7/7 routes).');
} finally {
  child.kill('SIGTERM');
  backend.close();
}
