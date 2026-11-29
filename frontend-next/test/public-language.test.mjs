import test from 'node:test';
import assert from 'node:assert/strict';
import { localizeCmsValue } from '../lib/cms-localization.ts';
import { getShopProductName } from '../lib/shop-products.ts';
import { formatDate } from '../lib/utils.ts';
import {
  normalizePublicLanguage,
  persistPublicLanguage,
  persistPublicLanguageCookie,
  PUBLIC_LANGUAGE_KEY,
  readPublicLanguage,
  togglePublicLanguage,
} from '../lib/public-language.ts';

test('public language is restricted to Bosnian and English, defaulting to Bosnian', () => {
  assert.equal(normalizePublicLanguage('en'), 'en');
  assert.equal(normalizePublicLanguage('bs'), 'bs');
  assert.equal(normalizePublicLanguage('fr'), 'bs');
  assert.equal(normalizePublicLanguage(null), 'bs');
  assert.equal(readPublicLanguage(), 'bs');
  assert.equal(togglePublicLanguage('bs'), 'en');
  assert.equal(togglePublicLanguage('en'), 'bs');
});

test('public language preference uses the legacy fk_lang storage key', () => {
  const values = new Map([[PUBLIC_LANGUAGE_KEY, 'en']]);
  const storage = {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value),
  };

  assert.equal(readPublicLanguage(storage), 'en');
  assert.equal(readPublicLanguage({ getItem: () => null }, 'theme=dark; fk_lang=en'), 'en');
  assert.equal(readPublicLanguage({ getItem() { throw new Error('storage denied'); } }, 'fk_lang=en'), 'en');
  persistPublicLanguage('bs', storage);
  assert.equal(values.get('fk_lang'), 'bs');
});

test('CMS content can use locale objects and sibling translation fields with safe fallback', () => {
  const source = {
    title: { bs: 'Naslov na bosanskom', en: 'English title' },
    subtitle_en: 'English subtitle',
    buttons: [{ label: 'Vijesti', labelEn: 'News' }],
    untouched: 'Legacy Bosnian copy',
  };

  assert.deepEqual(localizeCmsValue(source, 'en'), {
    title: 'English title',
    subtitle: 'English subtitle',
    buttons: [{ label: 'News' }],
    untouched: 'Legacy Bosnian copy',
  });
  assert.deepEqual(localizeCmsValue(source, 'bs'), {
    title: 'Naslov na bosanskom',
    subtitle: 'English subtitle',
    buttons: [{ label: 'Vijesti' }],
    untouched: 'Legacy Bosnian copy',
  });
});

test('public date formatting follows the selected language', () => {
  assert.equal(formatDate('2026-01-01T12:00:00Z', 'bs'), '01.01.2026');
  assert.equal(formatDate('2026-01-01T12:00:00Z', 'en'), '1 Jan 2026');
  assert.equal(formatDate('invalid', 'en'), '—');
});

test('shop product labels follow the selected language, including persisted cart items', () => {
  assert.equal(getShopProductName('dres-domaci', 'bs', 'Unknown item'), 'Dres domaći 24/25');
  assert.equal(getShopProductName('dres-domaci', 'en', 'Unknown item'), 'Home shirt 24/25');
  assert.equal(getShopProductName('unknown', 'en', 'Custom item'), 'Custom item');
});

test('server-visible language cookie mirrors the existing fk_lang preference', () => {
  const cookies = [];
  persistPublicLanguageCookie('en', (value) => cookies.push(value), true);
  assert.deepEqual(cookies, ['fk_lang=en; Path=/; Max-Age=31536000; SameSite=Lax; Secure']);
  persistPublicLanguageCookie('bs', (value) => cookies.push(value), false);
  assert.equal(cookies[1], 'fk_lang=bs; Path=/; Max-Age=31536000; SameSite=Lax');
});

test('storage failures safely fall back without blocking language selection', () => {
  const storage = {
    getItem() { throw new Error('storage denied'); },
    setItem() { throw new Error('storage denied'); },
  };

  assert.equal(readPublicLanguage(storage), 'bs');
  assert.doesNotThrow(() => persistPublicLanguage('en', storage));
});
