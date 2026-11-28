import type { LiveMatchData, LiveMatchEvent } from './live-match';

export type LiveStatsItem =
  | { kind: 'comparison'; id: string; label: string; home: number; away: number; homeClub: string; awayClub: string }
  | { kind: 'players'; id: string; label: string; home: Array<{ name: string; minute: number; ownGoal: boolean }>; away: Array<{ name: string; minute: number; ownGoal: boolean }>; homeClub: string; awayClub: string };

function sideFor(event: LiveMatchEvent, match: LiveMatchData): 'home' | 'away' | null {
  if (event.teamSide === 'home' || event.teamSide === 'away') return event.teamSide;
  if (event.player?.clubId && event.player.clubId === match.homeClubId) return 'home';
  if (event.player?.clubId && event.player.clubId === match.awayClubId) return 'away';
  return null;
}

function playerEvents(match: LiveMatchData, id: string, label: string, types: string[]): LiveStatsItem | null {
  const events = (match.events ?? []).filter((event) => types.includes(event.type));
  if (!events.length) return null;
  const home: Array<{ name: string; minute: number; ownGoal: boolean }> = [];
  const away: Array<{ name: string; minute: number; ownGoal: boolean }> = [];
  for (const event of events) {
    const side = sideFor(event, match);
    if (!side) continue;
    const list = side === 'home' ? home : away;
    list.push({
      name: event.player ? [event.player.firstName, event.player.lastName].filter(Boolean).join(' ') || 'Nepoznat' : 'Nepoznat',
      minute: event.minute,
      ownGoal: event.type === 'OWN_GOAL',
    });
  }
  if (!home.length && !away.length) return null;
  return { kind: 'players', id, label, home, away, homeClub: match.homeClub?.name ?? 'Domaćin', awayClub: match.awayClub?.name ?? 'Gost' };
}

function comparison(match: LiveMatchData, id: string, label: string, types: string[]): LiveStatsItem | null {
  let home = 0;
  let away = 0;
  for (const event of match.events ?? []) {
    if (!types.includes(event.type)) continue;
    const side = sideFor(event, match);
    if (side === 'home') home++;
    if (side === 'away') away++;
  }
  return home + away ? { kind: 'comparison', id, label, home, away, homeClub: match.homeClub?.name ?? 'Domaćin', awayClub: match.awayClub?.name ?? 'Gost' } : null;
}

export function buildLiveStats(match: LiveMatchData): LiveStatsItem[] {
  const result: LiveStatsItem[] = [];
  const lists: Array<[string, string, string[]]> = [
    ['goals', 'Golovi', ['GOAL', 'PENALTY_SCORED', 'OWN_GOAL']],
    ['yellow', 'Žuti kartoni', ['YELLOW_CARD', 'SECOND_YELLOW']],
    ['red', 'Crveni kartoni', ['RED_CARD', 'SECOND_YELLOW']],
  ];
  for (const [id, label, types] of lists) {
    const item = playerEvents(match, id, label, types);
    if (item) result.push(item);
  }
  const comparisons: Array<[string, string, string[]]> = [
    ['shots-on', 'Udarci u okvir gola', ['SHOT_ON_TARGET']],
    ['corners', 'Korneri', ['CORNER']],
    ['fouls', 'Prekršaji', ['FOUL']],
    ['offsides', 'Zaleđa', ['OFFSIDE']],
  ];
  for (const [id, label, types] of comparisons) {
    const item = comparison(match, id, label, types);
    if (item) result.push(item);
  }
  return result;
}
