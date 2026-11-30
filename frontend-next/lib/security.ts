export { toSafeVideoEmbedUrl } from './video-embed.mjs';

const LOGIN_LOOP_PATHS = new Set(['/prijava', '/admin/login']);

function hasControlChar(value: string): boolean {
  for (let i = 0; i < value.length; i += 1) {
    const code = value.charCodeAt(i);
    if (code <= 0x1f || code === 0x7f) return true;
  }
  return false;
}

/**
 * Validates a post-login `?next=` redirect target so open redirects
 * (`//evil.tld`, `https://evil.tld`, `/\evil.tld`, `javascript:...`) are blocked.
 */
export function sanitizeNextPath(
  raw: string | null | undefined,
  fallback = '/admin',
): string {
  if (!raw || typeof raw !== 'string') return fallback;
  const trimmed = raw.trim();
  if (
    !trimmed.startsWith('/') ||
    trimmed.startsWith('//') ||
    trimmed.includes('\\') ||
    hasControlChar(trimmed)
  ) {
    return fallback;
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed, 'http://local.invalid');
  } catch {
    return fallback;
  }

  if (parsed.origin !== 'http://local.invalid' || !parsed.pathname.startsWith('/')) {
    return fallback;
  }
  const normalizedPath = parsed.pathname.toLowerCase();
  if (LOGIN_LOOP_PATHS.has(normalizedPath)) return fallback;

  return `${parsed.pathname}${parsed.search}${parsed.hash}`;
}
