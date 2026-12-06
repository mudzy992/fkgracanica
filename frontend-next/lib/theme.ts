export type ThemeMode = 'dark' | 'light';

export const THEME_STORAGE_KEY = 'fk_theme';

/**
 * Synchronous pre-hydration script rendered inside <head> before first paint.
 * Sets .dark/.light class, data-theme, color-scheme, and html[lang] without
 * reading cookies() on the server (preserving Static/ISR rendering per Q2).
 */
export const PUBLIC_THEME_ENABLED = process.env.NEXT_PUBLIC_FEATURE_PUBLIC_THEME === 'true' || process.env.NEXT_PUBLIC_FEATURE_PUBLIC_THEME === '1';

export const THEME_INIT_SCRIPT =
  '(function(){try{var t=localStorage.getItem("fk_theme");var m=t==="light"||t==="dark"?t:(window.matchMedia&&window.matchMedia("(prefers-color-scheme: light)").matches?"light":"dark");if(!(window.location.pathname==="/admin"||window.location.pathname.indexOf("/admin/")===0)&&!PUBLIC_THEME_FLAG)m="dark";var r=document.documentElement;r.classList.toggle("dark",m==="dark");r.classList.toggle("light",m==="light");r.dataset.theme=m;r.style.colorScheme=m;var l=localStorage.getItem("fk_lang");if(!l){var c=document.cookie.match(/(?:^|; )fk_lang=(bs|en)(?:;|$)/);l=c?c[1]:"";}if(l==="en"||l==="bs"){r.lang=l;}}catch(e){}})();'.replace('PUBLIC_THEME_FLAG', PUBLIC_THEME_ENABLED ? 'true' : 'false');

/**
 * Deterministic SHA-256 CSP hash of THEME_INIT_SCRIPT (verified in unit tests).
 * Note: Next.js 16 App Router emits per-route/per-request inline RSC scripts
 * (TURBOPACK.push / self.__next_f.push). Per W3C CSP2/3, adding a hash to an
 * enforcing script-src disables 'unsafe-inline' and blocks Next hydration; see
 * docs/migration/01-FINDINGS.md (F-SEC-012) and next.config.mjs.
 */
export const THEME_INIT_SCRIPT_SHA256 = PUBLIC_THEME_ENABLED
  ? "'sha256-L6bV4TnNnHaEaD018K1s2nX3Vtu8QxcHkDCIZ63+C48='"
  : "'sha256-UAdDB6ntHKxrINtmav/11Y5b9WWGfPmQQUv2Rb2s6uM='";

export function normalizeTheme(raw: string | null | undefined): ThemeMode | null {
  if (raw === 'light' || raw === 'dark') return raw;
  return null;
}

export function readStoredTheme(): ThemeMode {
  if (typeof window === 'undefined') return 'dark';
  try {
    const stored = normalizeTheme(window.localStorage.getItem(THEME_STORAGE_KEY));
    if (stored) return stored;
    if (window.matchMedia?.('(prefers-color-scheme: light)').matches) return 'light';
  } catch {
    // Storage/matchMedia may be unavailable in restricted browsers.
  }
  return 'dark';
}

export function applyTheme(mode: ThemeMode): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  root.classList.toggle('dark', mode === 'dark');
  root.classList.toggle('light', mode === 'light');
  root.dataset.theme = mode;
  root.style.colorScheme = mode;
}

export function persistTheme(mode: ThemeMode): void {
  applyTheme(mode);
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, mode);
  } catch {
    // Ignore storage quota / privacy mode errors.
  }
}
