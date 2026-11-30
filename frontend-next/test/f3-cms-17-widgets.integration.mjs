import assert from 'node:assert/strict';
import http from 'node:http';
import { spawn } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));

const ALL_17_SECTIONS = [
  {
    id: 'w-1',
    widgetType: 'hero',
    sortOrder: 1,
    enabled: true,
    config: {
      foundedYear: '1945',
      title: 'Hero Svi Widgeti',
      subtitle: 'Test podnaslov',
      backgroundImage: 'javascript:alert("hero-bg")',
      buttons: [
        { label: 'Siguran Hero CTA', url: '/vijesti' },
        { label: 'Opasan Hero CTA', url: 'javascript:alert("hero-btn")' },
      ],
    },
  },
  {
    id: 'w-2',
    widgetType: 'news-feed',
    sortOrder: 2,
    enabled: true,
    config: {
      title: 'Widget Vijesti',
      limit: 2,
      viewAllUrl: 'javascript:alert("news-all")',
      viewAllLabel: 'Sve vijesti',
    },
  },
  {
    id: 'w-3',
    widgetType: 'gallery',
    sortOrder: 3,
    enabled: true,
    config: {
      title: 'Widget Galerija',
      mode: 'latest',
      limit: 2,
      viewAllUrl: '//evil.tld/gallery',
    },
  },
  {
    id: 'w-4',
    widgetType: 'sponsors',
    sortOrder: 4,
    enabled: true,
    config: {
      title: 'Widget Sponzori',
      limit: 6,
      viewAllUrl: 'javascript:alert("sponsors-all")',
    },
  },
  {
    id: 'w-5',
    widgetType: 'next-match',
    sortOrder: 5,
    enabled: true,
    config: {
      title: 'Widget Sljedeća Utakmica',
      backgroundImage: 'javascript:alert("nm-bg")',
    },
  },
  {
    id: 'w-6',
    widgetType: 'last-result',
    sortOrder: 6,
    enabled: true,
    config: { title: 'Widget Zadnji Rezultat' },
  },
  {
    id: 'w-7',
    widgetType: 'league-table',
    sortOrder: 7,
    enabled: true,
    config: { title: 'Widget Liga Tabela' },
  },
  {
    id: 'w-8',
    widgetType: 'featured-players',
    sortOrder: 8,
    enabled: true,
    config: {
      title: 'Widget Istaknuti Igrači',
      limit: 4,
      viewAllUrl: 'javascript:alert("players-all")',
    },
  },
  {
    id: 'w-9',
    widgetType: 'membership-cta',
    sortOrder: 9,
    enabled: true,
    config: {
      title: 'Widget Članstvo CTA',
      text: 'Učlani se danas.',
      buttonLabel: 'Članstvo dugme',
      buttonUrl: 'javascript:alert("mem-cta")',
    },
  },
  {
    id: 'w-10',
    widgetType: 'tickets-cta',
    sortOrder: 10,
    enabled: true,
    config: {
      title: 'Widget Ulaznice CTA',
      text: 'Kupi kartu online.',
      buttonLabel: 'Ulaznice dugme',
      buttonUrl: '//evil.tld/tickets',
    },
  },
  {
    id: 'w-11',
    widgetType: 'trophies',
    sortOrder: 11,
    enabled: true,
    config: {
      title: 'Widget Trofeji',
      limit: 4,
      viewAllUrl: 'javascript:alert("trophies-all")',
    },
  },
  {
    id: 'w-12',
    widgetType: 'newsletter',
    sortOrder: 12,
    enabled: true,
    config: {
      title: 'Widget Newsletter',
      description: 'Prijavi se na novosti.',
      buttonUrl: 'javascript:alert("nl-cta")',
    },
  },
  {
    id: 'w-13',
    widgetType: 'rich-text',
    sortOrder: 13,
    enabled: true,
    config: {
      html: '<p>Siguran Rich Text Blok</p><script>window.xssRichText=1</script><img src="x" onerror="alert(1)"><a href="javascript:alert(2)">Loš RT Link</a>',
    },
  },
  {
    id: 'w-14',
    widgetType: 'custom-html',
    sortOrder: 14,
    enabled: true,
    config: {
      html: '<p>Siguran Custom HTML Blok</p><iframe src="https://evil.tld/embed"></iframe><svg onload="alert(3)"></svg>',
    },
  },
  {
    id: 'w-15',
    widgetType: 'cta-band',
    sortOrder: 15,
    enabled: true,
    config: {
      title: 'Widget CTA Traka',
      text: 'Podrži klub na tribinama.',
      buttons: [
        { label: 'Kontakt Siguran', url: '/kontakt' },
        { label: 'Opasan Band CTA', url: 'javascript:alert("band")' },
      ],
    },
  },
  {
    id: 'w-16',
    widgetType: 'club-about-cta',
    sortOrder: 16,
    enabled: true,
    config: {},
  },
  {
    id: 'w-17',
    widgetType: 'footer-about',
    sortOrder: 17,
    enabled: true,
    config: { text: 'FOOTER_ABOUT_SENTINEL_MUST_NOT_APPEAR_IN_SECTIONS' },
  },
];

function startMockBackend() {
  const server = http.createServer((req, res) => {
    const pathname = new URL(req.url ?? '/', 'http://127.0.0.1').pathname;
    res.setHeader('Content-Type', 'application/json');

    if (pathname === '/api/v1/cms/pages/home' || pathname === '/api/v1/cms/pages/svi-widgeti') {
      res.end(JSON.stringify({
        id: 'page-17',
        slug: pathname.endsWith('/home') ? 'home' : 'svi-widgeti',
        title: 'Svi CMS Widgeti',
        sections: ALL_17_SECTIONS,
      }));
      return;
    }
    if (pathname === '/api/v1/settings/module-flags') {
      res.end(JSON.stringify({}));
      return;
    }
    if (pathname === '/api/v1/news/published') {
      res.end(JSON.stringify([
        { id: 'n1', slug: 'derbi-vijest', title: 'Derbi vijest iz widgeta', publishedAt: '2026-11-29T10:00:00Z' },
      ]));
      return;
    }
    if (pathname === '/api/v1/gallery') {
      res.end(JSON.stringify([
        { id: 'g1', slug: 'album-1', title: 'Album iz widgeta', photos: [{ id: 'p1', path: 'originals/a.jpg' }] },
      ]));
      return;
    }
    if (pathname === '/api/v1/sponsors') {
      res.end(JSON.stringify([
        { id: 's1', name: 'Sigurni Partner d.o.o.', url: 'https://partner.example.ba' },
        { id: 's2', name: 'Opasni Partner', url: 'javascript:alert("sponsor-xss")' },
      ]));
      return;
    }
    if (pathname === '/api/v1/matches') {
      res.end(JSON.stringify([
        {
          id: 'm-next',
          status: 'SCHEDULED',
          scheduledAt: '2027-05-01T15:00:00.000Z',
          homeClub: { name: 'FK Gračanica' },
          awayClub: { name: 'NK Budućnost' },
        },
        {
          id: 'm-last',
          status: 'FINISHED',
          scheduledAt: '2026-11-20T14:00:00.000Z',
          homeScore: 3,
          awayScore: 0,
          homeClub: { name: 'FK Gračanica' },
          awayClub: { name: 'FK Sloboda' },
        },
      ]));
      return;
    }
    if (pathname === '/api/v1/seasons') {
      res.end(JSON.stringify([{ id: 's-2026', name: '2026/27' }]));
      return;
    }
    if (pathname === '/api/v1/standings') {
      res.end(JSON.stringify([
        { clubId: 'c1', clubName: 'FK Gračanica', clubSlug: 'fk-gracanica', played: 12, points: 31 },
      ]));
      return;
    }
    if (pathname === '/api/v1/clubs/own') {
      res.end(JSON.stringify({ id: 'c1', name: 'FK Gračanica' }));
      return;
    }
    if (pathname === '/api/v1/players') {
      res.end(JSON.stringify([
        { id: 'pl-1', firstName: 'Edin', lastName: 'Husić', number: 10, position: 'MF' },
      ]));
      return;
    }
    if (pathname === '/api/v1/trophies') {
      res.end(JSON.stringify([
        { id: 'tr-1', name: 'Kup TK', year: 2024, competition: 'Kup' },
      ]));
      return;
    }
    if (pathname.startsWith('/api/v1/settings/public') || pathname.startsWith('/api/v1/cms/menus')) {
      res.end(JSON.stringify({}));
      return;
    }
    res.statusCode = 404;
    res.end(JSON.stringify({ message: 'Not found' }));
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
const nextPort = 3425;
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

  for (const routePath of ['/', '/p/svi-widgeti']) {
    const res = await fetch(`${origin}${routePath}`);
    assert.equal(res.status, 200, `Expected 200 on ${routePath}`);
    const html = await res.text();

    // Render assertions for all 17 CMS widget types:
    assert.match(html, /Hero Svi Widgeti/);                    // 1. hero
    assert.match(html, /Derbi vijest iz widgeta/);             // 2. news-feed
    assert.match(html, /Album iz widgeta/);                    // 3. gallery
    assert.match(html, /Sigurni Partner d\.o\.o\./);           // 4. sponsors
    assert.match(html, /https:\/\/partner\.example\.ba/);      // 4b. safe external sponsor link
    assert.match(html, /NK Budućnost/);                        // 5. next-match
    assert.match(html, /FK Sloboda/);                          // 6. last-result
    assert.match(html, /Widget Liga Tabela/);                  // 7. league-table
    assert.match(html, /Edin Husić/);                          // 8. featured-players
    assert.match(html, /Widget Članstvo CTA/);                 // 9. membership-cta
    assert.match(html, /Widget Ulaznice CTA/);                 // 10. tickets-cta
    assert.match(html, /Kup TK/);                              // 11. trophies
    assert.match(html, /Widget Newsletter/);                   // 12. newsletter
    assert.match(html, /Siguran Rich Text Blok/);              // 13. rich-text
    assert.match(html, /Siguran Custom HTML Blok/);            // 14. custom-html
    assert.match(html, /Widget CTA Traka/);                    // 15. cta-band
    assert.match(html, /\/o-klubu\/kuca-slavnih/);             // 16. club-about-cta
    assert.doesNotMatch(html, /FOOTER_ABOUT_SENTINEL/);        // 17. footer-about omitted from sections

    // Security assertions across ALL HTML & URL inputs:
    assert.doesNotMatch(html, /javascript:/i, `Found javascript: URL in ${routePath}`);
    assert.doesNotMatch(html, /evil\.tld/i, `Found evil.tld URL in ${routePath}`);
    assert.doesNotMatch(html, /xssRichText/i, `Found script payload in ${routePath}`);
    assert.doesNotMatch(html, /onerror\s*=/i, `Found onerror attribute in ${routePath}`);
    assert.doesNotMatch(html, /onload\s*=/i, `Found onload attribute in ${routePath}`);
    assert.doesNotMatch(html, /<iframe/i, `Found raw iframe in ${routePath}`);

    // Fallback safe links still work when viewAllUrl / buttonUrl were malicious:
    assert.match(html, /href="\/vijesti"/);
    assert.match(html, /href="\/galerija"/);
    assert.match(html, /href="\/sponzori"/);
    assert.match(html, /href="\/trofeji"/);
    assert.match(html, /href="\/tim"/);
    assert.match(html, /href="\/clanstvo"/);
    assert.match(html, /href="\/ulaznice"/);
    assert.match(html, /href="\/kontakt"/);

    console.log(`PASS: All 17 CMS widgets rendered & sanitized cleanly on ${routePath}`);
  }

  console.log('F3-2 all 17 CMS widgets render + security integration passed.');
} finally {
  child.kill('SIGTERM');
  backend.close();
}
