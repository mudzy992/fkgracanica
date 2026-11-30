export type LiveMatchState = { status: string; matchPeriod?: string | null; liveBreak?: string | null; homeScore: number; awayScore: number };
export type LiveAction = { key: string; label: string; path: string; confirm?: boolean };
const tied = (match: LiveMatchState) => match.homeScore === match.awayScore;
export function buildLiveActions(match: LiveMatchState): LiveAction[] {
  const actions: LiveAction[] = [];
  if (match.status === 'SCHEDULED') actions.push({ key: 'start', label: 'Započni utakmicu', path: 'start' });
  if (match.status === 'LIVE' && match.matchPeriod === 'FIRST_HALF') actions.push({ key: 'halftime', label: 'Poluvrijeme', path: 'halftime' }, { key: 'end-first', label: 'Završi utakmicu', path: 'end', confirm: true });
  if (match.status === 'HALFTIME' && (match.liveBreak ?? 'NONE') === 'REGULAR_HT') actions.push({ key: 'resume', label: 'Počni drugo poluvrijeme', path: 'resume' });
  if (match.status === 'LIVE' && match.matchPeriod === 'SECOND_HALF') actions.push(tied(match) ? { key: 'regular-end', label: 'Kraj regularnog dijela', path: 'regular-time/end' } : { key: 'end-second', label: 'Završi utakmicu', path: 'end', confirm: true });
  if (match.status === 'HALFTIME' && match.liveBreak === 'POST_REGULATION' && tied(match)) actions.push({ key: 'extra-start', label: 'Počni produžetke', path: 'extra-time/start' });
  if (match.status === 'LIVE' && match.matchPeriod === 'EXTRA_FIRST') actions.push({ key: 'extra-half', label: 'Pauza produžetaka', path: 'extra-time/halftime' });
  if (match.status === 'HALFTIME' && match.liveBreak === 'ET_HT') actions.push({ key: 'extra-resume', label: 'Drugi produžetak', path: 'extra-time/resume' });
  if (match.status === 'LIVE' && match.matchPeriod === 'EXTRA_SECOND') actions.push(tied(match) ? { key: 'extra-end', label: 'Kraj produžetaka', path: 'extra-time/end' } : { key: 'end-extra', label: 'Završi utakmicu', path: 'end', confirm: true });
  if (match.status === 'HALFTIME' && match.liveBreak === 'POST_EXTRA' && tied(match)) actions.push({ key: 'penalties', label: 'Počni penale', path: 'penalties/start' });
  if (match.status === 'LIVE' && match.matchPeriod === 'PENALTIES') actions.push({ key: 'penalties-end', label: 'Završi nakon penala', path: 'penalties/end', confirm: true });
  return actions;
}
export const LIVE_EVENT_TYPES = ['GOAL','OWN_GOAL','PENALTY_SCORED','PENALTY_MISSED','YELLOW_CARD','SECOND_YELLOW','RED_CARD','SUBSTITUTION','CORNER','FOUL','SHOT','SHOT_ON_TARGET','FREE_KICK','OFFSIDE','INJURY','VAR','SAVE'] as const;
export const LIVE_EVENT_LABELS: Record<string,string> = {GOAL:'Gol',OWN_GOAL:'Autogol',PENALTY_SCORED:'Penal gol',PENALTY_MISSED:'Promašen penal',YELLOW_CARD:'Žuti karton',SECOND_YELLOW:'Drugi žuti',RED_CARD:'Crveni karton',SUBSTITUTION:'Izmjena',CORNER:'Korner',FOUL:'Prekršaj',SHOT:'Udarac',SHOT_ON_TARGET:'Udarac u okvir',FREE_KICK:'Slobodan udarac',OFFSIDE:'Zaleđe',INJURY:'Povreda',VAR:'VAR',SAVE:'Odbrana'};
export function eventLabel(type: string): string { return LIVE_EVENT_LABELS[type] ?? type; }

export type LiveSocketState = 'connected' | 'reconnecting' | 'disconnected';
export type LiveConnectionState = 'ONLINE' | 'RECONNECTING' | 'OFFLINE';

export function deriveLiveConnectionState(
  isOnline: boolean,
  socketState: LiveSocketState,
): LiveConnectionState {
  if (!isOnline) return 'OFFLINE';
  if (socketState === 'connected') return 'ONLINE';
  return 'RECONNECTING';
}

export type LiveEventPayloadInput = {
  type: string;
  teamSide?: 'home' | 'away';
  minute?: string | number;
  playerId?: string;
  relatedPlayerId?: string;
  description?: string;
};

export type LiveEventPayload = {
  type: string;
  teamSide?: 'home' | 'away';
  minute?: number;
  playerId?: string;
  relatedPlayerId?: string;
  description?: string;
};

export function buildLiveEventPayload(input: LiveEventPayloadInput): LiveEventPayload {
  let minute: number | undefined;
  if (input.minute !== undefined && input.minute !== '') {
    const parsed = Number(input.minute);
    if (!Number.isInteger(parsed) || parsed < 0 || parsed > 130) {
      throw new Error('Minuta mora biti cijeli broj između 0 i 130.');
    }
    minute = parsed;
  }
  const description = input.description?.trim();
  return {
    type: input.type,
    teamSide: input.teamSide,
    minute,
    playerId: input.playerId || undefined,
    relatedPlayerId: input.relatedPlayerId || undefined,
    description: description || undefined,
  };
}

/**
 * Single-flight + short dedupe window guard to guarantee idempotency on jittery stadium connections
 * and prevent accidental double-tap goal/card/clock submissions.
 */
export function createLiveSingleFlightGuard(options?: { dedupeWindowMs?: number }) {
  const dedupeWindowMs = options?.dedupeWindowMs ?? 1200;
  const inFlight = new Set<string>();
  const lastSuccessAt = new Map<string, number>();

  return {
    async run<T>(actionKey: string, task: () => Promise<T>): Promise<T | undefined> {
      const now = Date.now();
      if (inFlight.has(actionKey)) return undefined;
      const previous = lastSuccessAt.get(actionKey);
      if (previous !== undefined && now - previous < dedupeWindowMs) {
        return undefined;
      }

      inFlight.add(actionKey);
      try {
        const result = await task();
        lastSuccessAt.set(actionKey, Date.now());
        return result;
      } finally {
        inFlight.delete(actionKey);
      }
    },
  };
}
