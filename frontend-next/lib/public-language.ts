export type PublicLanguage = 'bs' | 'en';

export const PUBLIC_LANGUAGE_KEY = 'fk_lang';

export function normalizePublicLanguage(value: unknown): PublicLanguage {
  return value === 'en' ? 'en' : 'bs';
}

export function togglePublicLanguage(language: PublicLanguage): PublicLanguage {
  return language === 'bs' ? 'en' : 'bs';
}

export function readPublicLanguage(storage?: Pick<Storage, 'getItem'>): PublicLanguage {
  try {
    const target = storage ?? window.localStorage;
    return normalizePublicLanguage(target.getItem(PUBLIC_LANGUAGE_KEY));
  } catch {
    return 'bs';
  }
}

export function persistPublicLanguage(
  language: PublicLanguage,
  storage?: Pick<Storage, 'setItem'>,
): void {
  try {
    const target = storage ?? window.localStorage;
    target.setItem(PUBLIC_LANGUAGE_KEY, language);
  } catch {
    // Language selection remains usable when browser storage is disabled.
  }
}
