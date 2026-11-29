import test from 'node:test';
import assert from 'node:assert/strict';
import {
  normalizePublicLanguage,
  persistPublicLanguage,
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
  persistPublicLanguage('bs', storage);
  assert.equal(values.get('fk_lang'), 'bs');
});

test('storage failures safely fall back without blocking language selection', () => {
  const storage = {
    getItem() { throw new Error('storage denied'); },
    setItem() { throw new Error('storage denied'); },
  };

  assert.equal(readPublicLanguage(storage), 'bs');
  assert.doesNotThrow(() => persistPublicLanguage('en', storage));
});
