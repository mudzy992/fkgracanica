import type { LiveMatchComment, LiveMatchData, LiveMatchEvent } from './live-match';

export interface RealtimeConfig {
  /** The build-configured HTTPS namespace, or a same-origin relative namespace. */
  url: string;
  /** Relative Engine.IO transport path, never Next BFF. */
  path: string;
}

const SAFE_RELATIVE_PATH_RE = /^\/(?!\/)(?!.*(?:^|\/)\.\.(?:\/|$))[A-Za-z0-9._/-]+$/;
const FORBIDDEN_BFF_PREFIX_RE = /^\/api\/(?:backend|auth|health)(?:\/|$)/i;

function normalizeSafeRelativePath(candidate: string | undefined, fallback: string): string {
  if (!candidate) return fallback;
  const trimmed = candidate.trim().replace(/\/+$/, '');
  if (!trimmed || !SAFE_RELATIVE_PATH_RE.test(trimmed)) return fallback;
  if (FORBIDDEN_BFF_PREFIX_RE.test(trimmed)) return fallback;
  return trimmed;
}

function parseNamespace(candidate: string | undefined): URL | undefined {
  if (!candidate || !/^https?:\/\//i.test(candidate)) return undefined;
  try {
    const parsed = new URL(candidate);
    if (parsed.username || parsed.password || parsed.search || parsed.hash || parsed.pathname.replace(/\/+$/, '') !== '/realtime') return undefined;
    return parsed;
  } catch { return undefined; }
}

/** configuredRealtimeUrl is the trusted build value, never request/user input. */
export function resolveRealtimeConfig(input: {
  realtimeUrl?: string;
  configuredRealtimeUrl?: string;
  socketPath?: string;
  origin?: string;
}): RealtimeConfig {
  const candidate = input.realtimeUrl?.trim();
  const path = normalizeSafeRelativePath(input.socketPath, '/socket.io');
  if (!candidate || candidate === '/realtime' || candidate === '/realtime/') return { url: '/realtime', path };
  const parsed = parseNamespace(candidate);
  if (!parsed) return { url: '/realtime', path };
  let sameOrigin = false;
  try { sameOrigin = !!input.origin && parsed.origin === new URL(input.origin).origin; } catch { /* invalid origin */ }
  const loopback = ['localhost', '127.0.0.1', '[::1]'].includes(parsed.hostname);
  if (parsed.protocol !== 'https:' && !(parsed.protocol === 'http:' && loopback && sameOrigin)) return { url: '/realtime', path };
  const configured = parseNamespace(input.configuredRealtimeUrl?.trim());
  // If a trusted build value is supplied, a different candidate is never accepted,
  // even if it happens to be same-origin. Browser calls supply no user candidate.
  if (input.configuredRealtimeUrl && (!configured || configured.href !== parsed.href)) return { url: '/realtime', path };
  // Existing same-origin E2E and deployments keep relative Socket.IO URLs.
  if (sameOrigin) return { url: '/realtime', path };
  if (parsed.protocol !== 'https:' || !configured) return { url: '/realtime', path };
  return { url: `${parsed.origin}/realtime`, path };
}

export function browserRealtimeConfig(): RealtimeConfig {
  // NEXT_PUBLIC values are statically embedded by Next at build time. No URL
  // from query strings, DOM, backend data, or users enters this function.
  const configuredRealtimeUrl = process.env.NEXT_PUBLIC_REALTIME_URL;
  return resolveRealtimeConfig({
    realtimeUrl: configuredRealtimeUrl,
    configuredRealtimeUrl,
    socketPath: process.env.NEXT_PUBLIC_SOCKET_IO_PATH,
    origin: typeof window !== 'undefined' ? window.location.origin : undefined,
  });
}

export type LiveRealtimeEventName =
  | 'match:score'
  | 'match:status'
  | 'match:clock'
  | 'match:event'
  | 'match:comment';

export function applyLiveRealtimeUpdate(
  match: LiveMatchData,
  eventName: LiveRealtimeEventName,
  payload: unknown,
): LiveMatchData {
  if (!payload || typeof payload !== 'object') return match;
  const update = payload as Record<string, unknown>;
  if (
    eventName !== 'match:event' &&
    eventName !== 'match:comment' &&
    typeof update.id === 'string' &&
    update.id !== match.id
  ) {
    return match;
  }
  if (eventName === 'match:event') {
    if (typeof update.matchId === 'string' && update.matchId !== match.id) return match;
    if (typeof update.id !== 'string' || typeof update.type !== 'string' || typeof update.minute !== 'number') {
      return match;
    }
    const incoming = update as unknown as LiveMatchEvent;
    return { ...match, events: [...(match.events ?? []).filter((item) => item.id !== incoming.id), incoming] };
  }
  if (eventName === 'match:comment') {
    if (typeof update.matchId === 'string' && update.matchId !== match.id) return match;
    if (typeof update.id !== 'string' || typeof update.message !== 'string') return match;
    const incoming = update as unknown as LiveMatchComment;
    return {
      ...match,
      liveComments: [...(match.liveComments ?? []).filter((item) => item.id !== incoming.id), incoming],
    };
  }
  if (eventName === 'match:clock') {
    return typeof update.displayMinute === 'number' && Number.isFinite(update.displayMinute)
      ? { ...match, minute: update.displayMinute }
      : match;
  }
  if (eventName === 'match:score') {
    const patch: Partial<LiveMatchData> = {};
    for (const key of ['homeScore', 'awayScore', 'minute', 'penaltyHomeScore', 'penaltyAwayScore'] as const) {
      if (typeof update[key] === 'number' && Number.isFinite(update[key])) patch[key] = update[key] as number;
    }
    return Object.keys(patch).length ? { ...match, ...patch } : match;
  }
  const allowed = [
    'status',
    'liveBreak',
    'matchPeriod',
    'clockStartedAt',
    'stoppageFirstHalf',
    'stoppageSecondHalf',
    'stoppageExtraFirst',
    'stoppageExtraSecond',
    'liveStreamUrl',
    'youtubeUrl',
    'reportStatus',
  ];
  const patch: Partial<LiveMatchData> = {};
  for (const key of allowed) if (key in update) (patch as Record<string, unknown>)[key] = update[key];
  return Object.keys(patch).length ? { ...match, ...patch } : match;
}
