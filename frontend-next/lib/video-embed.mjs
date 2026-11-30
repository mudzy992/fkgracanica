const YOUTUBE_HOSTS = new Set([
  'youtube.com',
  'www.youtube.com',
  'm.youtube.com',
  'youtu.be',
  'youtube-nocookie.com',
  'www.youtube-nocookie.com',
]);

const VIMEO_HOSTS = new Set(['vimeo.com', 'www.vimeo.com', 'player.vimeo.com']);
const YOUTUBE_ID_RE = /^[A-Za-z0-9_-]{11}$/;
const VIMEO_ID_RE = /^\d{4,15}$/;

function hasControlChar(value) {
  for (let i = 0; i < value.length; i += 1) {
    const code = value.charCodeAt(i);
    if (code <= 0x1f || code === 0x7f) return true;
  }
  return false;
}

function extractYouTubeId(parsed) {
  const host = parsed.hostname.toLowerCase();
  const segments = parsed.pathname.split('/').filter(Boolean);

  if (host === 'youtu.be') {
    const id = segments[0] ?? '';
    return YOUTUBE_ID_RE.test(id) ? id : null;
  }
  if (parsed.pathname === '/watch') {
    const id = parsed.searchParams.get('v') ?? '';
    return YOUTUBE_ID_RE.test(id) ? id : null;
  }
  if (
    segments.length >= 2 &&
    (segments[0] === 'embed' || segments[0] === 'shorts' || segments[0] === 'live')
  ) {
    const id = segments[1] ?? '';
    return YOUTUBE_ID_RE.test(id) ? id : null;
  }
  return null;
}

function extractVimeoId(parsed) {
  const host = parsed.hostname.toLowerCase();
  const segments = parsed.pathname.split('/').filter(Boolean);
  const candidate =
    host === 'player.vimeo.com' && segments[0] === 'video'
      ? (segments[1] ?? '')
      : (segments[0] ?? '');
  return VIMEO_ID_RE.test(candidate) ? candidate : null;
}

/**
 * Allows only HTTPS YouTube or Vimeo video URLs and normalizes them into safe
 * canonical embed URLs (`youtube-nocookie.com` / `player.vimeo.com`).
 * @param {string | null | undefined} raw
 * @returns {string | null}
 */
export function toSafeVideoEmbedUrl(raw) {
  if (!raw || typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed || hasControlChar(trimmed)) return null;

  let parsed;
  try {
    parsed = new URL(trimmed);
  } catch {
    return null;
  }

  if (parsed.protocol !== 'https:') return null;
  const host = parsed.hostname.toLowerCase();

  if (YOUTUBE_HOSTS.has(host)) {
    const id = extractYouTubeId(parsed);
    return id ? `https://www.youtube-nocookie.com/embed/${id}` : null;
  }
  if (VIMEO_HOSTS.has(host)) {
    const id = extractVimeoId(parsed);
    return id ? `https://player.vimeo.com/video/${id}` : null;
  }
  return null;
}
