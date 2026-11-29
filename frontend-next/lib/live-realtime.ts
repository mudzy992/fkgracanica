import type { LiveMatchData, LiveMatchEvent } from './live-match';

export interface RealtimeConfig {
  url: string;
  path: string;
}

export function resolveRealtimeConfig(input: {
  realtimeUrl?: string;
  socketPath?: string;
  origin: string;
}): RealtimeConfig {
  const fallbackUrl = `${input.origin.replace(/\/$/, '')}/realtime`;
  let url = fallbackUrl;
  if (input.realtimeUrl) {
    try {
      const candidate = new URL(input.realtimeUrl);
      if (['http:', 'https:'].includes(candidate.protocol) && !candidate.username && !candidate.password) {
        url = `${candidate.origin}${candidate.pathname.replace(/\/$/, '')}`;
      }
    } catch { /* Retain same-origin fallback for malformed configuration. */ }
  }
  const pathCandidate = input.socketPath ?? '';
  const path = /^\/(?!\/)(?!.*(?:^|\/)\.\.(?:\/|$))[A-Za-z0-9._/-]+$/.test(pathCandidate) ? pathCandidate : '/socket.io';
  return { url, path };
}

export function browserRealtimeConfig(): RealtimeConfig {
  return resolveRealtimeConfig({
    realtimeUrl: process.env.NEXT_PUBLIC_REALTIME_URL,
    socketPath: process.env.NEXT_PUBLIC_SOCKET_IO_PATH,
    origin: window.location.origin,
  });
}

export function applyLiveRealtimeUpdate(
  match: LiveMatchData,
  eventName: 'match:score' | 'match:status' | 'match:clock' | 'match:event',
  payload: unknown,
): LiveMatchData {
  if (!payload || typeof payload !== 'object') return match;
  const update = payload as Record<string, unknown>;
  if (eventName !== 'match:event' && typeof update.id === 'string' && update.id !== match.id) return match;
  if (eventName === 'match:event') {
    if (typeof update.id !== 'string' || typeof update.type !== 'string' || typeof update.minute !== 'number') return match;
    const incoming = update as unknown as LiveMatchEvent;
    return { ...match, events: [...(match.events ?? []).filter((item) => item.id !== incoming.id), incoming] };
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
  const allowed = ['status', 'liveBreak', 'matchPeriod', 'clockStartedAt', 'stoppageFirstHalf', 'stoppageSecondHalf', 'stoppageExtraFirst', 'stoppageExtraSecond', 'liveStreamUrl', 'youtubeUrl'];
  const patch: Partial<LiveMatchData> = {};
  for (const key of allowed) if (key in update) (patch as Record<string, unknown>)[key] = update[key];
  return Object.keys(patch).length ? { ...match, ...patch } : match;
}
