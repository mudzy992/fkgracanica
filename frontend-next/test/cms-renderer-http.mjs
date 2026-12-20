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
  id: 'cms-home', slug: 'home', title: 'Pocetna iz CMS-a', title_en: 'CMS home page', seoTitle: 'CMS naslov za SEO', seoTitle_en: 'CMS SEO title in English', seoDesc: 'CMS SEO opis', seoDesc_en: 'CMS SEO description in English',
  sections: [
    { id: 'hero-1', widgetType: 'hero', sortOrder: 1, enabled: true, config: { title: { bs: 'Dobro došli u Gračanicu', en: 'Welcome to Gračanica' }, subtitle: 'Stvarni CMS hero', subtitle_en: 'A real CMS hero', buttons: [{ label: 'Vijesti', label_en: 'News', url: '/vijesti' }] } },
    { id: 'html-1', widgetType: 'rich-text', sortOrder: 2, enabled: true, config: { html: { bs: '<h2>Siguran CMS tekst</h2><p>Tekst <strong>ostaje formatiran</strong>.</p><script>window.cmsInjected = true</script><a href="javascript:alert(1)">opasan link</a><img src="/safe.webp" onerror="richUnsafe()">', en: '<h2>Safe CMS text</h2><p>English text <strong>keeps formatting</strong>.</p><script>window.cmsInjected = true</script><a href="javascript:alert(1)">unsafe link</a>' } } },
    { id: 'about-1', widgetType: 'club-about-cta', sortOrder: 2.5, enabled: true, config: {} },
    { id: 'players-1', widgetType: 'featured-players', sortOrder: 2.6, enabled: true, config: { limit: 2 } },
    { id: 'league-1', widgetType: 'league-table', sortOrder: 2.7, enabled: true, config: {} },
    { id: 'custom-1', widgetType: 'custom-html', sortOrder: 2.9, enabled: true, config: { html: '<p>Prilagođeni tekst</p><script>customUnsafe()</script><a href="javascript:alert(2)">link</a><img src="/safe-custom.webp" onerror="customUnsafe()">' } },
    { id: 'cta-band-1', widgetType: 'cta-band', sortOrder: 2.95, enabled: true, config: { title: 'Pridruži se klubu', text: 'Plavo srce', buttons: [{ label: 'Pridruži se', url: '/clanstvo' }, { label: 'Piši nam', url: '/kontakt', variant: 'outline' }, { label: 'Nesiguran CTA', url: 'javascript:alert(3)' }] } },
    { id: 'news-1', widgetType: 'news-feed', sortOrder: 3, enabled: true, config: { title: 'Novosti', limit: 3, categoryId: 'category-1' } },
    { id: 'gallery-list', widgetType: 'gallery', sortOrder: 3.5, enabled: true, config: { title: 'Naši albumi', limit: 2 } },
    { id: 'gallery-1', widgetType: 'gallery', sortOrder: 4, enabled: true, config: { title: 'Odabrani album', mode: 'single', galleryId: 'album-1', limit: 1 } },
    { id: 'sponsors-1', widgetType: 'sponsors', sortOrder: 5, enabled: true, config: { title: 'Skriveni partneri', title_en: 'Hidden partners' } },
    { id: 'tickets-cta-1', widgetType: 'tickets-cta', sortOrder: 5.5, enabled: true, config: { title: 'Kupite ulaznice', title_en: 'Get your tickets', text: 'Vidimo se na stadionu.', text_en: 'See you at the stadium.', buttonLabel: 'Ulaznice', buttonLabel_en: 'Tickets', buttonUrl: '/ulaznice' } },
    { id: 'membership-cta-1', widgetType: 'membership-cta', sortOrder: 5.6, enabled: true, config: { title: 'Postani član', title_en: 'Become a member', text: 'Podrži naš klub.', text_en: 'Support our club.', buttonLabel: 'Učlani se', buttonLabel_en: 'Join now', buttonUrl: '/clanstvo' } },
    { id: 'disabled-1', widgetType: 'custom-html', sortOrder: 6, enabled: false, config: { html: '<p>Isključena sekcija</p>' } },
    { id: 'unsupported-1', widgetType: 'unregistered-widget', sortOrder: 7, enabled: true, config: { title: 'Ne smije prikazati config' } },
  ],
};

const backend = http.createServer((request, response) => {
  response.setHeader('content-type', 'application/json');
  const pathname = new URL(request.url, `http://127.0.0.1:${backendPort}`).pathname;
  if (pathname === '/api/v1/cms/pages/home') return response.end(JSON.stringify(page));
  if (pathname === '/api/v1/cms/pages/engleska') return response.end(JSON.stringify({ ...page, slug: 'engleska' }));
  if (pathname === '/api/v1/clubs/own') return response.end(JSON.stringify({ id: 'club-1', name: 'FK Gračanica' }));
  if (pathname === '/api/v1/players/p1/matches') return response.end(JSON.stringify([{ matchId: 'm1', scheduledAt: '2026-01-01T12:00:00Z', status: 'FINISHED', home: 'FK Test', away: 'Drugi klub', homeScore: 1, awayScore: 0, isStarter: true, events: [{ type: 'GOAL', minute: 5 }] }]));
  if (pathname === '/api/v1/players/p1/public') return response.end(JSON.stringify({ id: 'p1', firstName: 'Amar', lastName: 'Igrač', number: 9, position: 'FWD', season: { id: 'season-1', name: '2025/26' }, seasonStats: { goals: 3 }, careerTotals: { goals: 8 }, bio: 'Biografija igrača', club: { id: 'club-1', slug: 'club-test', name: 'FK Test' } }));
  if (pathname === '/api/v1/clubs/public/club-test') return response.end(JSON.stringify({ club: { id: 'club-1', slug: 'club-test', name: 'FK Test', isOwnClub: true }, stadium: { name: 'Gradski stadion', city: 'Gračanica' }, participations: [{ seasonId: 'edition-1', seasonName: '2025/26', yearStart: 2025, yearEnd: 2026, isActive: true, isLeague: true, competitionId: 'league-1', competitionName: 'Liga' }], squad: { formation: { def: 4, mid: 3, fwd: 3 }, slots: [{ id: 's1', lineRole: 'FWD', positionX: 75, positionY: 45, isBench: false, player: { id: 'p1', firstName: 'Amar', lastName: 'Igrač' } }] }, seasonStats: { season: { id: 'season-1', name: '2025/26' }, standing: { points: 42, goalsFor: 12, goalsAgainst: 5, played: 6, won: 4, drawn: 1, lost: 1, form: 'WD', clubName: 'FK Test' }, totals: { goals: 12, assists: 7, appearances: 60, yellowCards: 3, redCards: 0 }, players: [] } }));
  if (pathname === '/api/v1/clubs/club-1/squad') return response.end(JSON.stringify({ formation: { def: 4, mid: 4, fwd: 2 }, slots: [{ id: 's1', lineRole: 'FWD', positionX: 75, positionY: 45, isBench: false, player: { id: 'p1', firstName: 'Amar', lastName: 'Igrač', position: 'FWD' } }] }));
  if (pathname === '/api/v1/clubs/club-1/participations') return response.end(JSON.stringify([]));
  if (pathname === '/api/v1/clubs/club-1/stats') return response.end(JSON.stringify({ season: { id: 'season-1', name: '2025/26' }, standing: null, totals: { goals: 9, assists: 3, appearances: 12, yellowCards: 2, redCards: 0 }, players: [] }));
  if (pathname === '/api/v1/players') { assert.match(request.url, /activeOnly=true/); assert.match(request.url, /clubId=club-1/); return response.end(JSON.stringify([{ id: 'p1', firstName: 'Asim', lastName: 'Softić', number: 9, position: 'Napadač' }, { id: 'p2', firstName: 'Marko', lastName: 'Hadžić', number: null, photoPath: 'originals/igrac.jpg' }, { id: 'p3', firstName: 'Treći', lastName: 'Igrač' }])); }
  if (pathname === '/api/v1/seasons') return response.end(JSON.stringify([{ id: 'old', name: 'Stara sezona', yearStart: 2022, competitions: [] }, { id: 'active', name: 'Aktivna sezona', yearStart: 2025, isActive: true, competitions: [{ id: 'cup', competition: { name: 'Kup', isLeague: false } }, { id: 'liga', competition: { name: 'Prva liga', isLeague: true } }] }]));
  if (pathname === '/api/v1/statistics/standings') { assert.match(request.url, /seasonId=liga/); return response.end(JSON.stringify([{ clubId: 'club-1', clubName: 'FK Gračanica', clubSlug: 'gracanica', played: 4, won: 3, drawn: 1, lost: 0, goalsFor: 8, goalsAgainst: 2, goalDifference: 6, points: 10, form: 'WWDW' }])); }
  if (pathname === '/api/v1/club-timeline') return response.end(JSON.stringify([{ year: 1968 }, { year: 1945, imagePath: 'originals/story.jpg' }]));
  if (pathname === '/api/v1/hall-of-fame') return response.end(JSON.stringify([{ photoPath: 'originals/legend.jpg' }]));
  if (pathname === '/api/v1/settings/public') return response.end(JSON.stringify({}));
  if (pathname === '/api/v1/matches') return response.end(JSON.stringify([]));
  if (pathname === '/api/v1/settings/module-flags') return response.end(JSON.stringify({ 'modules.gallery': 'true', 'modules.sponsors': 'false', 'modules.news': 'true' }));
  if (pathname === '/api/v1/news-categories') return response.end(JSON.stringify([{ id: 'category-1', slug: 'klub', name: 'Klub', name_en: 'Club news' }]));
  if (pathname === '/api/v1/news/published' && request.url.includes('?')) assert.match(request.url, /categoryId=category-1/);
  if (pathname === '/api/v1/news/published') return response.end(JSON.stringify([{ id: 'news-1', slug: 'testna-vijest', relatedMatches: [{ matchId: 'live-test' }], title: 'Naslov stvarne vijesti', title_en: 'English listing headline', excerpt: 'Sažetak', excerpt_en: 'English listing summary', publishedAt: '2026-01-01T12:00:00Z' }]));
  if (pathname === '/api/v1/news/slug/testna-vijest') return response.end(JSON.stringify({ id: 'news-1', slug: 'testna-vijest', title: 'Naslov vijesti', title_en: 'English headline', excerpt: 'Bosanski sažetak', excerpt_en: 'English article summary', content: '<p>Tekst vijesti.</p>', content_en: '<p>English story body.</p>', gallery: { photos: [{ id: 'photo-1', path: '/uploads/photo.jpg', caption: 'Trening' }] }, relatedMatches: [{ match: { id: 'match-1', homeClub: { name: 'Gračanica' }, awayClub: { name: 'Gosti' }, homeScore: 2, awayScore: 1 } }], relatedPlayers: [{ player: { id: 'player-1', firstName: 'Test', lastName: 'Igrač', number: 7, position: 'MID' } }], seoTitle: 'SEO naslov vijesti', seoTitle_en: 'English article SEO', seoDesc: 'SEO opis vijesti', seoDesc_en: 'English article SEO description', publishedAt: '2026-01-01T12:00:00Z' }));
  if (pathname === '/api/v1/gallery') return response.end(JSON.stringify([{ id: 'album-1', slug: 'hero-album', title: 'Album naslov', photos: [] }, { id: 'album-2', slug: 'trening', title: 'Album treninga', photos: [{ id: 'cover', path: 'originals/trening.jpg' }] }, { id: 'album-3', slug: 'treci', title: 'Treći album', photos: [] }]));
  if (pathname === '/api/v1/gallery/slug/hero-album') return response.end(JSON.stringify({ id: 'album-1', slug: 'hero-album', title: 'Album naslov', photos: [{ id: 'photo-1', path: 'originals/kapiten.webp', caption: 'Kapiten' }] }));
  if (pathname === '/api/v1/statistics/matches/live-test/overview') return response.end(JSON.stringify({ team: { home: { goals: 1, shots: 2 }, away: { goals: 0, shots: 1 } }, players: { home: [], away: [] } }));
  if (pathname === '/api/v1/matches/live-no-stream') return response.end(JSON.stringify({ id: 'live-no-stream', status: 'LIVE', scheduledAt: '2026-01-01T12:00:00Z', homeScore: 2, awayScore: 1, homeClub: { name: 'Domaći klub' }, awayClub: { name: 'Gostujući klub' }, events: [{ id: 'e1', type: 'GOAL', minute: 42, description: 'Pogodak', description_en: 'English goal description' }] }));
  if (pathname === '/api/v1/matches/broadcast-test' || pathname === '/api/v1/matches/halftime-test') return response.end(JSON.stringify({ id: pathname.endsWith('broadcast-test') ? 'broadcast-test' : 'halftime-test', status: pathname.endsWith('broadcast-test') ? 'LIVE' : 'HALFTIME', liveStreamUrl: 'javascript:alert(1)', scheduledAt: '2026-01-01T12:00:00Z', homeScore: 2, awayScore: 1, homeClub: { name: 'Domaći klub' }, awayClub: { name: 'Gostujući klub' }, events: [] }));
  if (pathname === '/api/v1/matches/scheduled-test') return response.end(JSON.stringify({ id: 'scheduled-test', status: 'SCHEDULED', scheduledAt: '2099-01-01T12:00:00Z', homeClub: { name: 'Domaći klub' }, awayClub: { name: 'Gostujući klub' } }));
  if (pathname === '/api/v1/matches/live-test') return response.end(JSON.stringify({ id: 'live-test', status: 'FINISHED', youtubeUrl: 'javascript:alert(1)', highlights: [{ id: 'clip-1', title: 'Sažetak utakmice', youtubeUrl: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ', startSeconds: 75 }], homeScore: 1, awayScore: 0, scheduledAt: '2026-01-01T12:00:00Z', homeClubId: 'home', awayClubId: 'away', lineup: [{ id: 'lineup-1', clubId: 'home', isStarter: true, player: { id: 'player-1', firstName: 'Test', lastName: 'Igrač' } }], homeClub: { id: 'home', name: 'Domaći klub', name_en: 'Home Town FC' }, awayClub: { id: 'away', name: 'Gostujući klub', name_en: 'Away FC' }, events: [{ id: 'event-1', type: 'GOAL', minute: 42, description: 'Opis pogotka', description_en: 'English goal description' }] }));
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
  assert.match(html, /card-lift relative min-h-\[400px\]/);
  assert.match(html, /href="\/vijesti\/testna-vijest"/);
  const newsSection = html.slice(html.indexOf('<section id="vijesti"'));
  assert.match(newsSection, /href="\/vijesti"[^>]*>Sve vijesti<\/a>/);
  assert.ok(newsSection.indexOf('Naslov stvarne vijesti') < newsSection.indexOf('>Sve vijesti</a>'), 'all-news CTA follows the news cards');
  assert.match(html, /Pročitaj više/);
  assert.match(html, /Naši albumi/);
  assert.match(html, /Album treninga/);
  assert.match(html, /medium\/trening.webp/);
  assert.doesNotMatch(html, /Treći album/);
  assert.match(html, /Kapiten/);
  assert.match(html, /Otvori fotografiju 1: Kapiten/);
  assert.match(html, /FK Gračanica od 1945\. vodi u priču koja završava u Kući slavnih/);
  assert.match(html, /prođi kroz njegove ere/);
  assert.match(html, /originals\/story.jpg/);
  assert.match(html, /originals\/legend.jpg/);
  assert.match(html, /Pregledaj O klubu/);
  assert.match(html, /Prva liga/);
  assert.match(html, /Kup/);
  assert.match(html, /\+6/);
  assert.match(html, /8(?:<!-- -->)?: ?(?:<!-- -->)?2/);
  assert.match(html, /bg-primary\/15 font-medium/);
  assert.match(html, /Asim/);
  assert.match(html, /Napadač/);
  assert.match(html, /href="\/igrac\/p1"/);
  assert.match(html, /medium\/igrac.webp/);
  assert.doesNotMatch(html, /Treći/);
  assert.match(html, /text-primary-light">9</);
  assert.match(html, /Siguran CMS tekst/);
  assert.match(html, /ostaje formatiran/);
  assert.match(html, /<title>CMS naslov za SEO<\/title>/);
  assert.match(html, /name="description" content="CMS SEO opis"/);
  assert.doesNotMatch(html, /cmsInjected|javascript:alert/);
  assert.match(html, /Pridruži se klubu/);
  assert.match(html, /href="\/clanstvo"[^>]*>|class="btn-hero-primary group inline-flex"/);
  assert.match(html, /btn-hero-outline/);
  assert.doesNotMatch(html, /Nesiguran CTA|javascript:alert\(3\)/);
  assert.match(html, /Prilagođeni tekst/);
  assert.match(html, /safe-custom.webp/);
  assert.doesNotMatch(html, /richUnsafe|customUnsafe|onerror|javascript:alert/);
  const renderedHtml = html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '');
  assert.equal([...renderedHtml.matchAll(/<main\b[^>]*id="sadrzaj"/g)].length, 1, 'the streamed shell has a single main landmark');
  const newsletterInputs = [...renderedHtml.matchAll(/<input[^>]*id="([^"]+)"[^>]*type="email"/g)];
  assert.ok(newsletterInputs.length >= 2, 'each action widget renders the newsletter form');
  assert.equal(new Set(newsletterInputs.map(match => match[1])).size, newsletterInputs.length, 'every rendered newsletter input has a unique ID');
  for (const [, id] of newsletterInputs) assert.ok(renderedHtml.includes(`for="${id}"`), `newsletter input ${id} has an associated label`);
  assert.match(renderedHtml, /Članstvo, ulaznice i novosti/);
  assert.match(renderedHtml, /Osiguraj svoje mjesto na stadionu/);
  assert.match(html, /Kupite ulaznice/);
  assert.match(html, /Vidimo se na stadionu\./);
  assert.match(html, />Ulaznice</);
  assert.match(html, /Postani član/);
  assert.match(html, /Podrži naš klub\./);
  assert.doesNotMatch(html, /Skriveni partneri|Isključena sekcija|Ne smije prikazati config/);

  const englishResponse = await fetch(`${base}/`, { headers: { cookie: 'fk_lang=en' } });
  assert.match(englishResponse.headers.get('cache-control') ?? '', /private/);
  assert.match(englishResponse.headers.get('cache-control') ?? '', /no-store/);
  const englishHtml = await englishResponse.text();
  // RootLayout no longer reads cookies() (Q2 ISR), so pre-hydration script syncs html[lang] while SSR body/SEO stay localized.
  assert.match(englishHtml, /id="fk-theme-init"/);
  assert.match(englishHtml, /CMS SEO title in English/);
  assert.match(englishHtml, /name="description" content="CMS SEO description in English"/);
  assert.match(englishHtml, /Welcome to Gračanica/);
  assert.match(englishHtml, /A real CMS hero/);
  assert.match(englishHtml, />News</);
  assert.match(englishHtml, /Safe CMS text/);
  assert.match(englishHtml, /English text/);
  assert.match(englishHtml, /keeps formatting/);
  assert.match(englishHtml, /Get your tickets/);
  assert.match(englishHtml, /See you at the stadium\./);
  assert.match(englishHtml, />Tickets</);
  assert.match(englishHtml, /Become a member/);
  assert.match(englishHtml, /Support our club\./);
  assert.match(englishHtml, />Join now</);
  assert.doesNotMatch(englishHtml, /Kupite ulaznice|Postani član|Podrži naš klub\./);
  assert.doesNotMatch(englishHtml, /window\.cmsInjected|javascript:alert/);

  const englishCmsResponse = await fetch(`${base}/p/engleska`, { headers: { cookie: 'fk_lang=en' } });
  const englishCmsHtml = await englishCmsResponse.text();
  assert.equal(englishCmsResponse.status, 200);
  assert.match(englishCmsHtml, /<title>[^<]*CMS SEO title in English[^<]*<\/title>/);
  assert.match(englishCmsHtml, /name="description" content="CMS SEO description in English"/);
  assert.match(englishCmsHtml, /Welcome to Gračanica/);
  assert.match(englishCmsHtml, /Safe CMS text/);
  const cmsPageMarkup = englishCmsHtml.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '');
  assert.match(cmsPageMarkup, /Prilagođeni tekst/);
  assert.doesNotMatch(cmsPageMarkup, /onerror|javascript:alert/i);
  assert.doesNotMatch(englishCmsHtml, /<script>window\.cmsInjected|<script>customUnsafe/);

  const englishNewsResponse = await fetch(`${base}/vijesti`, { headers: { cookie: 'fk_lang=en' } });
  const englishNewsHtml = await englishNewsResponse.text();
  assert.equal(englishNewsResponse.status, 200);
  assert.match(englishNewsHtml, /id="fk-theme-init"/);
  assert.match(englishNewsHtml, /<title>[^<]*FK Gračanica — News/);
  assert.match(englishNewsHtml, /name="description" content="The latest FK Gračanica news, reports, and announcements"/);
  assert.match(englishNewsHtml, /English listing headline/);
  assert.match(englishNewsHtml, /English listing summary/);
  assert.match(englishNewsHtml, /Club news/);

  const englishArticleResponse = await fetch(`${base}/vijesti/testna-vijest`, { headers: { cookie: 'fk_lang=en' } });
  const englishArticleHtml = await englishArticleResponse.text();
  assert.equal(englishArticleResponse.status, 200);
  assert.match(englishArticleHtml, /<header class="relative min-h-\[50vh\]/);
  assert.match(englishArticleHtml, /rich-content text-base leading-relaxed sm:text-lg/);
  assert.match(englishArticleHtml, /Otvori: Trening/);
  assert.match(englishArticleHtml, /Povezane utakmice/);
  assert.match(englishArticleHtml, /href="\/utakmice\/match-1"/);
  assert.match(englishArticleHtml, /Povezani igrači/);
  assert.match(englishArticleHtml, /Komentari/);
  assert.match(englishArticleHtml, /Prijavite se/);
  assert.match(englishArticleHtml, /href="\/igrac\/player-1"/);
  assert.match(englishArticleHtml, /<title>[^<]*English article SEO/);
  assert.match(englishArticleHtml, /name="description" content="English article SEO description"/);
  assert.match(englishArticleHtml, /English headline/);
  assert.match(englishArticleHtml, /English story body/);

  const leagueResponse = await fetch(`${base}/liga`);
  const leagueHtml = await leagueResponse.text();
  assert.equal(leagueResponse.status, 200);
  assert.match(leagueHtml, /Prvenstvo/);
  assert.match(leagueHtml, /Aktivna sezona/);
  assert.match(leagueHtml, /Stara sezona/);
  assert.match(leagueHtml, /Bodovi lidera/);
  assert.match(leagueHtml, /Ukupna tabela/);
  assert.match(leagueHtml, /href="\/klub\/gracanica"/);
  assert.match(leagueHtml, /<th scope="col"/);
  assert.match(leagueHtml, /FK Gračanica/);

  const matchResponse = await fetch(`${base}/utakmice/live-test`);
  const matchHtml = await matchResponse.text();
  assert.equal(matchResponse.status, 200);
  assert.match(matchHtml, /bg-\[image:var\(--gradient-page-hero\)\]/);
  assert.match(matchHtml, /Domaći klub/);
  assert.match(matchHtml, /Gostujući klub/);
  assert.match(matchHtml, /Završena/);
  assert.match(matchHtml, /href="\/live\/live-test"/);
  assert.match(matchHtml, /Live prikaz/);
  assert.match(matchHtml, /Postave/);
  assert.match(matchHtml, /Startna postava/);
  assert.match(matchHtml, /href="\/igrac\/player-1"/);
  assert.match(matchHtml, /Statistika utakmice/);
  assert.match(matchHtml, /Događaji/);
  assert.match(matchHtml, /Povezane vijesti/);
  assert.match(matchHtml, /Naslov stvarne vijesti/);
  assert.match(matchHtml, /Video sažeci/);
  assert.match(matchHtml, /Video nije dostupan/);
  assert.match(matchHtml, /youtube-nocookie.com\/embed\/dQw4w9WgXcQ/);
  assert.doesNotMatch(matchHtml, /src="javascript:/);
  assert.match(matchHtml, /42/);
  assert.match(matchHtml, /font-display text-5xl font-bold tabular-nums/);

  const scheduledResponse = await fetch(`${base}/live/scheduled-test`);
  const scheduledHtml = await scheduledResponse.text();
  assert.equal(scheduledResponse.status, 200);
  assert.match(scheduledHtml, /Uskoro uživo/);
  assert.match(scheduledHtml, /Domaći klub/);
  assert.match(scheduledHtml, /Gostujući klub/);
  assert.match(scheduledHtml, /href="\/utakmice\/scheduled-test"/);
  assert.doesNotMatch(scheduledHtml, /Rezultat/);

  const noStreamResponse = await fetch(`${base}/live/live-no-stream`);
  const noStreamHtml = await noStreamResponse.text();
  assert.equal(noStreamResponse.status, 200);
  assert.match(noStreamHtml, /Live centar/);
  assert.match(noStreamHtml, /Događaji/);
  assert.match(noStreamHtml, /Pogodak/);
  assert.match(noStreamHtml, /href="\/utakmice\/live-no-stream"/);

  const broadcastResponse = await fetch(`${base}/live/broadcast-test`);
  const broadcastHtml = await broadcastResponse.text();
  assert.equal(broadcastResponse.status, 200);
  assert.match(broadcastHtml, /Prijenos nije dostupan/);
  assert.match(broadcastHtml, /aria-expanded="false"/);
  assert.match(broadcastHtml, /Gostujući klub/);
  assert.doesNotMatch(broadcastHtml, /src="javascript:/);
  const playerResponse = await fetch(`${base}/igrac/p1`);
  const playerHtml = await playerResponse.text();
  assert.equal(playerResponse.status, 200);
  for (const text of ['Amar', 'Igrač', 'Napadač', 'FK Test', '/klub/club-test', 'Biografija igrača', 'Karijera (ukupno)', 'Drugi klub']) assert.ok(playerHtml.includes(text), `player missing ${text}`);

  const clubResponse = await fetch(`${base}/klub/club-test`);
  const clubHtml = await clubResponse.text();
  assert.equal(clubResponse.status, 200);
  for (const text of ['Profil kluba', 'FK Test', 'Gradski stadion', '4-3-3', '2025/26', 'Stranica prvog tima', 'Startna postava', 'Takmičenja', '2025/26', 'Statistike sezone']) assert.ok(clubHtml.includes(text), `club missing ${text}`);

  const teamResponse = await fetch(`${base}/tim`);
  const teamHtml = await teamResponse.text();
  assert.equal(teamResponse.status, 200);
  for (const text of ['Profesionalni kadar', '4-4-2', '2025/26', 'Amar', 'Startna postava', 'A. Igrač', 'Napad', 'Statistike sezone']) assert.ok(teamHtml.includes(text), `team missing ${text}`);

  const halftimeResponse = await fetch(`${base}/live/halftime-test`);
  const halftimeHtml = await halftimeResponse.text();
  assert.equal(halftimeResponse.status, 200);
  assert.match(halftimeHtml, /Poluvrijeme/);
  assert.match(halftimeHtml, /Naši partneri/);
  assert.match(halftimeHtml, /Statistika — 1\. poluvrijeme/);
  assert.doesNotMatch(halftimeHtml, /aria-expanded="false"/);

  const englishLiveResponse = await fetch(`${base}/live/live-test`, { headers: { cookie: 'fk_lang=en' } });
  const englishLiveHtml = await englishLiveResponse.text();
  assert.equal(englishLiveResponse.status, 200);
  assert.match(englishLiveHtml, /Home Town FC/);
  assert.match(englishLiveHtml, /Away FC/);
  const englishOngoingResponse = await fetch(`${base}/live/live-no-stream`, { headers: { cookie: 'fk_lang=en' } });
  const englishOngoingHtml = await englishOngoingResponse.text();
  assert.equal(englishOngoingResponse.status, 200);
  assert.match(englishOngoingHtml, /English goal description/);
  assert.match(englishLiveHtml, /<title>[^<]*Home Town FC – Away FC/);
  console.log('Next SSR smoke: bilingual CMS/home/news/live, localized route SEO, widgets, module flags and safe rich text — OK');
} finally {
  server.kill('SIGTERM');
  backend.close();
  await new Promise((resolve) => {
    if (server.exitCode !== null) return resolve();
    server.once('exit', resolve);
    setTimeout(() => { server.kill('SIGKILL'); resolve(); }, 3000).unref();
  });
}
