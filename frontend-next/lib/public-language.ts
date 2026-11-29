export type PublicLanguage = 'bs' | 'en';

export const PUBLIC_LANGUAGE_KEY = 'fk_lang';

export function normalizePublicLanguage(value: unknown): PublicLanguage {
  return value === 'en' ? 'en' : 'bs';
}

export function togglePublicLanguage(language: PublicLanguage): PublicLanguage {
  return language === 'bs' ? 'en' : 'bs';
}

export function readPublicLanguage(
  storage?: Pick<Storage, 'getItem'>,
  cookieString?: string,
): PublicLanguage {
  let storedValue: string | null = null;
  try {
    const target = storage ?? window.localStorage;
    storedValue = target.getItem(PUBLIC_LANGUAGE_KEY);
  } catch {
    // A cookie fallback below keeps the server-visible preference usable.
  }
  if (storedValue !== null) return normalizePublicLanguage(storedValue);

  try {
    const cookie = cookieString ?? (typeof document !== 'undefined' ? document.cookie : '');
    const savedCookie = cookie.split(';').map((part) => part.trim()).find((part) => part.startsWith(`${PUBLIC_LANGUAGE_KEY}=`));
    return normalizePublicLanguage(savedCookie?.slice(`${PUBLIC_LANGUAGE_KEY}=`.length));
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

export function persistPublicLanguageCookie(
  language: PublicLanguage,
  writeCookie?: (value: string) => void,
  secure = typeof location !== 'undefined' && location.protocol === 'https:',
): void {
  try {
    const writer = writeCookie ?? (typeof document !== 'undefined' ? (value: string) => { document.cookie = value; } : null);
    if (!writer) return;
    writer(`${PUBLIC_LANGUAGE_KEY}=${language}; Path=/; Max-Age=31536000; SameSite=Lax${secure ? '; Secure' : ''}`);
  } catch {
    // The localStorage preference remains authoritative if cookies are blocked.
  }
}
