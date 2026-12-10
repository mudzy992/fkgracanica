import assert from 'node:assert/strict';
import test from 'node:test';
import { buildPublicNav, cmsMenuHref, hasPublicStaffAccess, isCmsWidgetEnabled, isPublicModuleEnabled, resolvePublicModule, shouldUsePublicShell } from '../lib/public-site.ts';

test('admin, sign-in and showcase routes keep their dedicated shells', () => {
  assert.equal(shouldUsePublicShell('/admin'), false);
  assert.equal(shouldUsePublicShell('/admin/vijesti'), false);
  assert.equal(shouldUsePublicShell('/prijava'), false);
  assert.equal(shouldUsePublicShell('/platforma'), false);
  assert.equal(shouldUsePublicShell('/vijesti'), true);
});

test('public account menu exposes staff link only to accounts with permissions', () => {
  assert.equal(hasPublicStaffAccess(undefined), false);
  assert.equal(hasPublicStaffAccess([]), false);
  assert.equal(hasPublicStaffAccess(['news.manage']), true);
});

test('public route module resolution prefers the most specific path', () => {
  assert.equal(resolvePublicModule('/o-klubu/kuca-slavnih'), 'modules.hallOfFame');
  assert.equal(resolvePublicModule('/o-klubu/kuca-slavnih/persona'), 'modules.hallOfFame');
  assert.equal(resolvePublicModule('/o-klubu'), 'modules.timeline');
  assert.equal(resolvePublicModule('/p/custom-page'), 'modules.cms');
  assert.equal(resolvePublicModule('/unknown'), null);
});

test('module flags hide disabled routes but keep routes without a module enabled', () => {
  const flags = { 'modules.hallOfFame': 'false', 'modules.news': 'false' };
  assert.equal(isPublicModuleEnabled(flags, '/o-klubu/kuca-slavnih'), false);
  assert.equal(isPublicModuleEnabled(flags, '/vijesti/slug'), false);
  assert.equal(isPublicModuleEnabled(flags, '/custom-link'), true);
});

test('CMS widgets honor public module flags and default to enabled if flags are unavailable', () => {
  assert.equal(isCmsWidgetEnabled({ 'modules.news': 'false' }, 'news-feed'), false);
  assert.equal(isCmsWidgetEnabled({ 'modules.competitions': 'false' }, 'league-table'), false);
  assert.equal(isCmsWidgetEnabled({ 'feature.membership': 'true' }, 'membership-cta'), true);
  assert.equal(isCmsWidgetEnabled(null, 'news-feed'), true);
  assert.equal(isCmsWidgetEnabled({}, 'rich-text'), true);
});

test('CMS menu destinations support external URLs, paths, pages, and home', () => {
  assert.equal(cmsMenuHref({ label: 'Vanjski', externalUrl: 'https://example.org' }), 'https://example.org');
  assert.equal(cmsMenuHref({ label: 'Putanja', path: '/kontakt' }), '/kontakt');
  assert.equal(cmsMenuHref({ label: 'Home', page: { slug: 'home' } }), '/');
  assert.equal(cmsMenuHref({ label: 'Stranica', page: { slug: 'o-klubu' } }), '/p/o-klubu');
});

test('CMS menu replaces fallback links, hides disabled items, and applies public module flags', () => {
  const links = buildPublicNav([
    { label: 'Vijesti', path: '/vijesti' },
    { label: 'Legende', path: '/o-klubu/kuca-slavnih' },
    { label: 'Eksterni link', externalUrl: 'https://example.org' },
    { label: 'Skriven', path: '/kontakt', enabled: false },
  ], { 'modules.news': 'false', 'modules.hallOfFame': 'true' });
  assert.deepEqual(links.map(({ label }) => label), ['Legende', 'Eksterni link']);
  assert.equal(links[1].external, true);
});

test('fallback navigation is localized while CMS menu labels remain authoritative', () => {
  assert.deepEqual(buildPublicNav(null, null, 'en').map((item) => item.label), ['Home', 'About', 'News', 'Gallery', 'Team', 'League', 'Sponsors', 'Trophies', 'Contact']);
  assert.equal(buildPublicNav(null).some((item) => item.href === '/vijesti'), true);
  assert.deepEqual(buildPublicNav([{ label: 'Jedini link', label_en: 'One link', path: '/kontakt' }], null, 'bs').map((item) => item.label), ['Jedini link']);
  assert.deepEqual(buildPublicNav([{ label: 'Jedini link', label_en: 'One link', path: '/kontakt' }], null, 'en').map((item) => item.label), ['Jedini link']);
  assert.deepEqual(buildPublicNav([{ label: { bs: 'O nama', en: 'About us' }, path: '/o-klubu' }], null, 'en').map((item) => item.label), ['O nama']);
});

test('fallback navigation uses the Vite Bosnian labels', () => {
  assert.deepEqual(buildPublicNav(null, null, 'bs').map(item => item.label), ['Početna', 'O klubu', 'Vijesti', 'Galerija', 'Tim', 'Liga', 'Sponzori', 'Trofeji', 'Kontakt']);
});

test('shell navigation uses Vite first-prefix filtering for hall of fame', () => {
  const menu = [{ label: 'Legende', path: '/o-klubu/kuca-slavnih' }];
  assert.equal(buildPublicNav(menu, { 'modules.timeline': 'false', 'modules.hallOfFame': 'true' }).length, 0);
  assert.equal(buildPublicNav(menu, { 'modules.timeline': 'true', 'modules.hallOfFame': 'false' }).length, 1);
});
