import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildArticleLd,
  buildSportsOrganizationLd,
  serializeJsonLd,
  SITEMAP_STATIC_PUBLIC_PATHS,
  toAbsoluteSiteUrl,
} from '../lib/seo-json-ld.ts';

test('SportsOrganization JSON-LD matches Schema.org shape with absolute URLs', () => {
  const ld = buildSportsOrganizationLd({
    name: 'FK Gračanica',
    siteUrl: 'https://fkgracanica.ba/',
    crestUrl: '/icons/icon-512.png',
  });
  assert.equal(ld['@context'], 'https://schema.org');
  assert.equal(ld['@type'], 'SportsOrganization');
  assert.equal(ld.name, 'FK Gračanica');
  assert.equal(ld.url, 'https://fkgracanica.ba/');
  assert.equal(ld.logo, 'https://fkgracanica.ba/icons/icon-512.png');
});

test('Article JSON-LD matches Schema.org shape and handles optional fields', () => {
  const ld = buildArticleLd({
    headline: 'Pobjeda u derbiju',
    description: 'Sažetak utakmice',
    path: '/vijesti/pobjeda-u-derbiju',
    siteUrl: 'https://fkgracanica.ba',
    image: '/api/backend/uploads/files/medium/derbi.webp',
    datePublished: '2026-11-29T10:00:00.000Z',
  });
  assert.equal(ld['@type'], 'Article');
  assert.equal(ld.url, 'https://fkgracanica.ba/vijesti/pobjeda-u-derbiju');
  assert.equal(ld.image, 'https://fkgracanica.ba/api/backend/uploads/files/medium/derbi.webp');
  assert.equal(ld.datePublished, '2026-11-29T10:00:00.000Z');
});

test('serializeJsonLd neutralizes script breakout sequences (<, >, &, line separators)', () => {
  const raw = serializeJsonLd({ headline: '</script><script>alert(1)</script>&\u2028' });
  assert.doesNotMatch(raw, /<\/script>/i);
  assert.match(raw, /\\u003c\/script\\u003e/);
  assert.match(raw, /\\u0026/);
  assert.match(raw, /\\u2028/);
});

test('sitemap static public paths exclude 301 redirect sources and noindex routes', () => {
  assert.equal(SITEMAP_STATIC_PUBLIC_PATHS.includes('/hall-of-fame'), false);
  assert.equal(SITEMAP_STATIC_PUBLIC_PATHS.includes('/prijava'), false);
  assert.equal(SITEMAP_STATIC_PUBLIC_PATHS.includes('/placanje/monri'), false);
  assert.equal(SITEMAP_STATIC_PUBLIC_PATHS.includes('/newsletter/unsubscribe'), false);
  assert.equal(SITEMAP_STATIC_PUBLIC_PATHS.includes('/pretraga'), false);
  assert.equal(toAbsoluteSiteUrl('https://fkgracanica.ba/', '/vijesti'), 'https://fkgracanica.ba/vijesti');
});
