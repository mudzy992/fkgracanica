import assert from 'node:assert/strict';
import test from 'node:test';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { legacyRouteRedirects } from '../lib/legacy-route-redirects.mjs';

const root = resolve(fileURLToPath(new URL('../..', import.meta.url)));
const appDir = resolve(root, 'frontend-next/app');
const legacyPublic = [
  '/', '/platforma', '/live/:id', '/prijava', '/o-klubu', '/vijesti', '/vijesti/:slug',
  '/galerija', '/galerija/:slug', '/sponzori', '/trofeji', '/tim', '/klub/:slug',
  '/igrac/:id', '/liga', '/utakmice/:id', '/kontakt', '/pretraga', '/aplikacija',
  '/o-klubu/kuca-slavnih', '/hall-of-fame', '/muzej', '/newsletter/unsubscribe',
  '/placanje/monri', '/clanstvo', '/ulaznice', '/p/:slug',
];
const legacyAdmin = [
  '/admin', '/admin/stanje', '/admin/analytics', '/admin/settings', '/admin/app-releases',
  '/admin/notifications', '/admin/users', '/admin/roles', '/admin/cms', '/admin/cms/pages/:id',
  '/admin/media', '/admin/audit', '/admin/news', '/admin/news/new', '/admin/news/:id/edit',
  '/admin/gallery', '/admin/gallery/new', '/admin/gallery/:id/edit', '/admin/sponsors',
  '/admin/trophies', '/admin/club-timeline', '/admin/clubs', '/admin/clubs/:id', '/admin/players',
  '/admin/competitions', '/admin/seasons/:seasonId',
  '/admin/seasons/:seasonId/competitions/:editionId', '/admin/competitions/seasons/:seasonId',
  '/admin/rounds', '/admin/matches', '/admin/live/pending', '/admin/live/:id',
  '/admin/matches/:id/report', '/admin/membership', '/admin/ticketing', '/admin/finance',
  '/admin/heritage', '/admin/hall-of-fame', '/admin/museum', '/admin/comms',
  '/admin/contact', '/admin/newsletter', '/admin/login',
];
function routeExists(pattern) {
  const path = pattern.split('?')[0].replace(/^\/+|\/+$/g, '');
  const segments = path ? path.split('/') : [];
  const walk = (directory, index) => {
    if (index === segments.length) return existsSync(resolve(directory, 'page.tsx'));
    const segment = segments[index];
    if (/^:[\w]+$/.test(segment)) {
      return readdirSync(directory, { withFileTypes: true }).some((entry) => entry.isDirectory() && /^\[.+\]$/.test(entry.name) && walk(resolve(directory, entry.name), index + 1));
    }
    return walk(resolve(directory, segment), index + 1);
  };
  return walk(appDir, 0);
}

const bySource = new Map(legacyRouteRedirects.map((item) => [item.source, item]));
test('legacy React Router path inventory is either served directly or redirected to a Next page', () => {
  assert.equal(bySource.size, legacyRouteRedirects.length, 'legacy redirect sources must be unique');
  for (const source of [...legacyPublic, ...legacyAdmin]) {
    const redirect = bySource.get(source);
    const destination = redirect?.destination ?? source;
    assert.ok(routeExists(destination), `${source} has no Next route or compatibility destination: ${destination}`);
  }
});

test('Next config installs every audited compatibility redirect as a permanent 301', () => {
  const config = readFileSync(resolve(root, 'frontend-next/next.config.mjs'), 'utf8');
  assert.match(config, /legacyRouteRedirects\.map\(\(redirect\) => \(\{ \.\.\.redirect, statusCode: 301 \}\)\)/);
  for (const redirect of legacyRouteRedirects) {
    assert.ok(redirect.source.startsWith('/'), `redirect source must be an absolute path: ${redirect.source}`);
    assert.ok(routeExists(redirect.destination), `${redirect.source} points to missing Next page ${redirect.destination}`);
  }
});

test('legacy tab aliases point to Next components that consume the matching tab query', () => {
  const redirects = new Map(legacyRouteRedirects.map(({ source, destination }) => [source, destination]));
  const usersPage = readFileSync(resolve(appDir, 'admin/korisnici/page.tsx'), 'utf8');
  const communications = readFileSync(resolve(root, 'frontend-next/components/admin/communications/CommunicationsAdmin.tsx'), 'utf8');
  const heritage = readFileSync(resolve(root, 'frontend-next/components/admin/heritage/HeritageAdmin.tsx'), 'utf8');

  assert.equal(redirects.get('/admin/roles'), '/admin/korisnici?tab=roles');
  assert.match(
    usersPage,
    /userAdminTabFor\(\s*permissions,\s*new URLSearchParams\(window\.location\.search\)\.get\('tab'\),?\s*\)/,
  );
  assert.equal(redirects.get('/admin/contact'), '/admin/komunikacije?tab=contact');
  assert.equal(redirects.get('/admin/newsletter'), '/admin/komunikacije?tab=newsletter');
  assert.match(communications, /get\('tab'\);\s*if\s*\(requested\s*===\s*'newsletter'/);
  assert.match(communications, /else\s+if\s*\(requested\s*===\s*'contact'/);
  assert.equal(redirects.get('/admin/hall-of-fame'), '/admin/naslijede?tab=hall-of-fame');
  assert.equal(redirects.get('/admin/museum'), '/admin/naslijede?tab=museum');
  assert.match(heritage, /get\('tab'\);\s*if\s*\(requested\s*===\s*'hall-of-fame'/);
  assert.match(heritage, /else\s+if\s*\(requested\s*===\s*'museum'/);
});

test('legacy public match listing redirects to league', () => {
  assert.equal(bySource.get('/utakmice')?.destination, '/liga');
});
