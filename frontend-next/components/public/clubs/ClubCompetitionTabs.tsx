'use client';
import { useContext, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { NewsSectionTitle } from '@/components/news/NewsSectionTitle';
import { PublicModuleFlagsContext } from '@/components/public/ShowcaseGate';
import { LeagueStandingsMobile } from '@/components/public/cms/league/LeagueStandingsMobile';
import { LeagueStandingsTable } from '@/components/public/cms/league/LeagueStandingsTable';
import { ClubCrest, ClubLink, type StandingRow } from '@/components/public/cms/league/shared';
import { participationLabel, pickDefaultParticipation, type ClubParticipation } from '@/lib/club-participation';
import { defaultClubRound, matchIsInRound, roundLabel, type ClubRound, type RoundMatch } from '@/lib/club-round';
import { formatSarajevoDate, formatSarajevoDateTime } from '@/lib/public-date';

type Club = { name: string; slug?: string; crestPath?: string | null; logoPath?: string | null };
type Match = RoundMatch & { id: string; scheduledAt: string; homeClubId?: string; awayClubId?: string; homeClub?: Club | null; awayClub?: Club | null; homeScore?: number | null; awayScore?: number | null };
function Pill({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return <button type="button" onClick={onClick} className={`rounded-full px-4 py-2 text-xs font-semibold uppercase tracking-wider transition ${active ? 'bg-primary text-white shadow-[0_0_20px_rgba(0,102,255,0.35)]' : 'glass-premium text-white/80 hover:text-white'}`}>{children}</button>;
}
async function getList<T>(path: string, signal: AbortSignal): Promise<T[]> {
  const response = await fetch(`/api/backend${path}`, { signal, cache: 'no-store' });
  if (!response.ok) throw new Error('Club competition request failed');
  const data: unknown = await response.json();
  if (Array.isArray(data)) return data as T[];
  if (data && typeof data === 'object' && 'data' in data && Array.isArray(data.data)) return data.data as T[];
  throw new Error('Invalid club competition response');
}
function ClubCell({ club, home }: { club?: Club | null; home?: boolean }) {
  if (!club) return <span className="text-white/75">—</span>;
  const name = club.slug ? <ClubLink slug={club.slug} name={club.name} /> : <span className="text-sm font-medium text-white">{club.name}</span>;
  const crest = <ClubCrest club={{ name: club.name, crestPath: club.crestPath ?? club.logoPath }} size="sm" />;
  return <div className={`flex items-center gap-2 ${home ? 'justify-end' : ''}`}>{home ? <>{name}{crest}</> : <>{crest}{name}</>}</div>;
}
function MatchesTable({ matches, clubId }: { matches: Match[]; clubId: string }) {
  if (!matches.length) return <p className="text-sm text-text-muted">Nema utakmica u posljednjem kolu.</p>;
  const sorted = [...matches].sort((a, b) => Date.parse(a.scheduledAt) - Date.parse(b.scheduledAt));
  return <div className="border-gradient-club glass-premium overflow-hidden rounded-2xl"><div className="overflow-x-auto"><table className="w-full min-w-[520px] text-sm"><thead><tr className="border-b border-white/10 text-left text-[10px] font-semibold uppercase tracking-wider text-white/75"><th scope="col" className="hidden p-4 sm:table-cell">Datum</th><th scope="col" className="p-4 text-right">Domaćin</th><th scope="col" className="p-4 text-center">Rez.</th><th scope="col" className="p-4">Gost</th></tr></thead><tbody>{sorted.map((m) => <tr key={m.id} className={`border-b border-white/5 transition last:border-0 hover:bg-white/[0.03] ${m.homeClubId === clubId || m.awayClubId === clubId ? 'bg-primary/10' : ''}`}><td className="hidden p-4 text-white/75 sm:table-cell"><span className="block">{formatSarajevoDate(m.scheduledAt)}</span><span className="text-[10px] text-white/75">{formatSarajevoDateTime(m.scheduledAt).split(' ').slice(1).join(' ')}</span></td><td className="p-3 sm:p-4"><ClubCell club={m.homeClub} home /></td><td className="p-3 text-center sm:p-4"><Link href={`/utakmice/${encodeURIComponent(m.id)}`} className="font-display inline-block min-w-[3.5rem] rounded-lg bg-white/5 px-2 py-1 text-base font-bold tabular-nums text-white transition hover:bg-primary/20 hover:text-primary-light">{m.homeScore}:{m.awayScore}</Link></td><td className="p-3 sm:p-4"><ClubCell club={m.awayClub} /></td></tr>)}</tbody></table></div></div>;
}
export function ClubCompetitionTabs({ clubId, participations }: { clubId: string; participations: ClubParticipation[] }) {
  const flags = useContext(PublicModuleFlagsContext);
  const [tab, setTab] = useState<'rounds' | 'standings'>('rounds');
  const [seasonId, setSeasonId] = useState(() => pickDefaultParticipation(participations)?.seasonId);
  const [data, setData] = useState<{ rounds: ClubRound[]; matches: Match[]; standings: StandingRow[] } | null>(null);
  const [error, setError] = useState(false);
  const [roundNumber, setRoundNumber] = useState<number | null>(null);
  const enabled = flags?.['modules.competitions'] !== 'false';
  useEffect(() => {
    if (!seasonId || !enabled) return;
    const controller = new AbortController();
    const id = encodeURIComponent(seasonId);
    setError(false); setData(null);
    Promise.all([getList<ClubRound>(`/rounds?seasonId=${id}`, controller.signal), getList<Match>(`/matches?seasonId=${id}`, controller.signal), getList<StandingRow>(`/statistics/standings?seasonId=${id}`, controller.signal)])
      .then(([rounds, matches, standings]) => { setData({ rounds, matches, standings }); setRoundNumber(defaultClubRound(rounds, matches)); })
      .catch(() => { if (!controller.signal.aborted) setError(true); });
    return () => controller.abort();
  }, [seasonId, enabled]);
  const rounds = useMemo(() => [...(data?.rounds ?? [])].sort((a, b) => a.number - b.number), [data]);
  if (!enabled || !seasonId) return null;
  const selected = participations.find((p) => p.seasonId === seasonId);
  const selectedRound = rounds.find((r) => r.number === roundNumber);
  const matches = selectedRound ? (data?.matches ?? []).filter((m) => matchIsInRound(m, selectedRound)) : [];
  return <section><NewsSectionTitle>Takmičenja</NewsSectionTitle>
    {participations.length > 1 && <div className="mb-4 flex flex-wrap gap-2">{participations.map((p) => <Pill key={p.seasonId} active={p.seasonId === seasonId} onClick={() => setSeasonId(p.seasonId)}>{participationLabel(p)}</Pill>)}</div>}
    <div className="mb-5 flex flex-wrap items-center justify-between gap-3">{selected && <p className="text-sm text-white/75">{participationLabel(selected)}</p>}<div className="flex flex-wrap gap-2"><Pill active={tab === 'rounds'} onClick={() => setTab('rounds')}>Kola</Pill><Pill active={tab === 'standings'} onClick={() => setTab('standings')}>Tabela</Pill></div></div>
    {error ? <p role="alert" className="text-sm text-text-muted">Podatke nije moguće učitati. Provjerite vezu i pokušajte ponovo.</p> : !data ? <div className="h-64 animate-pulse rounded-2xl bg-surface" /> : tab === 'standings' ? <div className="border-gradient-club glass-premium overflow-hidden rounded-2xl"><LeagueStandingsMobile rows={data.standings} highlightClubId={clubId} /><div className="hidden overflow-x-auto lg:block"><LeagueStandingsTable rows={data.standings} highlightClubId={clubId} /></div></div> : <div className="space-y-3">{rounds.length > 1 && <div className="-mx-1 flex flex-wrap items-center gap-2 overflow-x-auto px-1 pb-1">{rounds.map((round) => <Pill key={round.id} active={roundNumber === round.number} onClick={() => setRoundNumber(round.number)}>{roundLabel(round)}</Pill>)}</div>}{selectedRound && <p className="text-center text-sm font-medium text-primary-light">{roundLabel(selectedRound)}</p>}<MatchesTable matches={matches} clubId={clubId} /></div>}
  </section>;
}
