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

function playerEvents(match: LiveMatchData, id: string, label: string, types: string[], unknownLabel: string, homeLabel: string, awayLabel: string): LiveStatsItem | null {
  const events = (match.events ?? []).filter((event) => types.includes(event.type));
  if (!events.length) return null;
  const home: Array<{ name: string; minute: number; ownGoal: boolean }> = [];
  const away: Array<{ name: string; minute: number; ownGoal: boolean }> = [];
  for (const event of events) {
    const side = sideFor(event, match);
    if (!side) continue;
    const list = side === 'home' ? home : away;
    list.push({
      name: event.player ? [event.player.firstName, event.player.lastName].filter(Boolean).join(' ') || unknownLabel : unknownLabel,
      minute: event.minute,
      ownGoal: event.type === 'OWN_GOAL',
    });
  }
  if (!home.length && !away.length) return null;
  return { kind: 'players', id, label, home, away, homeClub: match.homeClub?.name ?? homeLabel, awayClub: match.awayClub?.name ?? awayLabel };
}

function comparison(match: LiveMatchData, id: string, label: string, types: string[], homeLabel: string, awayLabel: string): LiveStatsItem | null {
  let home = 0;
  let away = 0;
  for (const event of match.events ?? []) {
    if (!types.includes(event.type)) continue;
    const side = sideFor(event, match);
    if (side === 'home') home++;
    if (side === 'away') away++;
  }
  return home + away ? { kind: 'comparison', id, label, home, away, homeClub: match.homeClub?.name ?? homeLabel, awayClub: match.awayClub?.name ?? awayLabel } : null;
}

export function buildLiveStats(match: LiveMatchData, language: 'bs' | 'en' = 'bs'): LiveStatsItem[] {
  const result: LiveStatsItem[] = [];
  const labels = language === 'en'
    ? { goals: 'Goals', yellow: 'Yellow cards', red: 'Red cards', shots: 'Shots on target', corners: 'Corners', fouls: 'Fouls', offsides: 'Offsides', home: 'Home', away: 'Away', unknown: 'Unknown' }
    : { goals: 'Golovi', yellow: 'Žuti kartoni', red: 'Crveni kartoni', shots: 'Udarci u okvir gola', corners: 'Korneri', fouls: 'Prekršaji', offsides: 'Zaleđa', home: 'Domaćin', away: 'Gost', unknown: 'Nepoznat' };
  const lists: Array<[string, string, string[]]> = [
    ['goals', labels.goals, ['GOAL', 'PENALTY_SCORED', 'OWN_GOAL']],
    ['yellow', labels.yellow, ['YELLOW_CARD', 'SECOND_YELLOW']],
    ['red', labels.red, ['RED_CARD', 'SECOND_YELLOW']],
  ];

  for (const [id, label, types] of lists) {
    const item = playerEvents(match, id, label, types, labels.unknown, labels.home, labels.away);
    if (item) result.push(item);
  }
  const comparisons: Array<[string, string, string[]]> = [
    ['shots-on', labels.shots, ['SHOT_ON_TARGET']],
    ['corners', labels.corners, ['CORNER']],
    ['fouls', labels.fouls, ['FOUL']],
    ['offsides', labels.offsides, ['OFFSIDE']],
  ];
  for (const [id, label, types] of comparisons) {
    const item = comparison(match, id, label, types, labels.home, labels.away);
    if (item) result.push(item);
  }
  return result;
}
