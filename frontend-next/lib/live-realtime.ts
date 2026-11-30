import type { LiveMatchComment, LiveMatchData, LiveMatchEvent } from './live-match';

export interface RealtimeConfig {
  /** Always a relative namespace path (e.g. '/realtime') routed via same-domain reverse proxy. */
  url: string;
  /** Always a relative reverse-proxy Engine.IO path (e.g. '/socket.io'), never Next BFF. */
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

function normalizeSameOriginNamespace(realtimeUrl: string | undefined, origin: string | undefined): string {
  if (!realtimeUrl) return '/realtime';
  const trimmed = realtimeUrl.trim();
  if (trimmed.startsWith('/')) {
    return normalizeSafeRelativePath(trimmed, '/realtime');
  }
  // If an absolute URL is supplied, accept ONLY when it matches the current browser origin
  // and normalize it down to its relative pathname (no cross-origin Socket.IO / no CORS changes).
  if (origin) {
    try {
      const base = new URL(origin);
      const parsed = new URL(trimmed);
      if (
        ['http:', 'https:'].includes(parsed.protocol) &&
        !parsed.username &&
        !parsed.password &&
        parsed.origin === base.origin
      ) {
        return normalizeSafeRelativePath(parsed.pathname, '/realtime');
      }
    } catch {
      return '/realtime';
    }
  }
  return '/realtime';
}

export function resolveRealtimeConfig(input: {
  realtimeUrl?: string;
  socketPath?: string;
  origin?: string;
}): RealtimeConfig {
  const url = normalizeSameOriginNamespace(input.realtimeUrl, input.origin);
  const path = normalizeSafeRelativePath(input.socketPath, '/socket.io');
  return { url, path };
}

export function browserRealtimeConfig(): RealtimeConfig {
  return resolveRealtimeConfig({
    realtimeUrl: process.env.NEXT_PUBLIC_REALTIME_URL,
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
