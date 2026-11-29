import type { PublicLanguage } from './public-language';

const SUFFIXES: Record<PublicLanguage, string[]> = {
  bs: ['_bs', 'Bs'],
  en: ['_en', 'En'],
};
const FALLBACK_SUFFIXES: Record<PublicLanguage, string[]> = {
  bs: ['_en', 'En'],
  en: ['_bs', 'Bs'],
};

function translationKey(key: string, suffixes: string[]): { base: string; suffix: string } | null {
  for (const suffix of suffixes) {
    if (key.endsWith(suffix) && key.length > suffix.length) {
      return { base: key.slice(0, -suffix.length), suffix };
    }
  }
  return null;
}

/**
 * Selects CMS bilingual values while keeping the current single-language
 * payloads intact. Editors may use `{ bs, en }` values or sibling `title_en`
 * / `titleEn` fields; when a translation is missing the available language is
 * retained instead of hiding content.
 */
export function localizeCmsValue(value: unknown, language: PublicLanguage): unknown {
  if (Array.isArray(value)) return value.map((item) => localizeCmsValue(item, language));
  if (!value || typeof value !== 'object') return value;

  const record = value as Record<string, unknown>;
  const keys = Object.keys(record);
  if (keys.length > 0 && keys.every((key) => key === 'bs' || key === 'en')) {
    const selected = record[language] ?? record[language === 'en' ? 'bs' : 'en'];
    return localizeCmsValue(selected, language);
  }

  const selectedSuffixes = SUFFIXES[language];
  const fallbackSuffixes = FALLBACK_SUFFIXES[language];
  const translations = new Map<string, { selected?: unknown; fallback?: unknown }>();
  for (const [key, entry] of Object.entries(record)) {
    const selectedKey = translationKey(key, selectedSuffixes);
    if (selectedKey) {
      translations.set(selectedKey.base, { ...translations.get(selectedKey.base), selected: entry });
      continue;
    }
    const fallbackKey = translationKey(key, fallbackSuffixes);
    if (fallbackKey) {
      translations.set(fallbackKey.base, { ...translations.get(fallbackKey.base), fallback: entry });
    }
  }

  const result: Record<string, unknown> = {};
  for (const [key, entry] of Object.entries(record)) {
    if (translationKey(key, selectedSuffixes) || translationKey(key, fallbackSuffixes)) continue;
    const variants = translations.get(key);
    const selected = variants?.selected ?? entry ?? variants?.fallback;
    result[key] = localizeCmsValue(selected, language);
  }

  for (const [key, variants] of translations) {
    if (!(key in result)) {
      result[key] = localizeCmsValue(variants.selected ?? variants.fallback, language);
    }
  }
  return result;
}
