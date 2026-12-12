import { NewsSectionTitle } from '../news/NewsSectionTitle';
import { PlayerPortraitCard } from './PlayerPortraitCard';
import type { SquadSlot, TeamPlayer } from './TeamFormationSection';
import type { ClubSeasonStats } from './types';

export function TeamRosterSections({ slots, stats }: { slots: SquadSlot[]; stats: ClubSeasonStats | null }) {
  const statsMap = new Map((stats?.players ?? []).filter((player) => player.stats).map((player) => [player.id, player.stats]));
  const all = slots.filter((slot) => slot.player).map((slot) => slot.player as TeamPlayer);
  const starters = slots.filter((slot) => !slot.isBench && slot.player).map((slot) => slot.player as TeamPlayer);
  const bench = slots.filter((slot) => slot.isBench && slot.player);
  const scorers = [...(stats?.players ?? [])].filter((player) => (player.stats?.goals ?? 0) > 0).sort((a, b) => (b.stats?.goals ?? 0) - (a.stats?.goals ?? 0)).slice(0, 3).map((player) => all.find((p) => p.id === player.id)).filter((p): p is TeamPlayer => Boolean(p));
  const groups = [['GK', 'Golmani'], ['DEF', 'Odbrana'], ['MID', 'Vezni red'], ['FWD', 'Napad']].map(([position, label]) => ({ position, label, players: starters.filter((p) => p.position === position) })).filter((group) => group.players.length);
  return <>
    {scorers.length > 0 && <section><NewsSectionTitle>Strijelci sezone</NewsSectionTitle><div className="grid gap-4 sm:grid-cols-3">{scorers.map((player) => <PlayerPortraitCard key={player.id} player={player} stats={statsMap.get(player.id)} spotlight />)}</div></section>}
    <div className="space-y-12">
      {bench.length > 0 && <section><NewsSectionTitle>Klupa</NewsSectionTitle><div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:gap-4 lg:grid-cols-4">{bench.map((slot) => <PlayerPortraitCard key={slot.id} player={slot.player!} stats={statsMap.get(slot.player!.id)} />)}</div></section>}
      {groups.map((group) => <section key={group.position}><NewsSectionTitle>{group.label}</NewsSectionTitle><div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:gap-4 lg:grid-cols-4">{group.players.map((player) => <PlayerPortraitCard key={player.id} player={player} stats={statsMap.get(player.id)} />)}</div></section>)}
    </div>
  </>;
}
