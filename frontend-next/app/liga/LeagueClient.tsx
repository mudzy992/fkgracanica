'use client';

import { useEffect, useState } from 'react';
import { Calendar, Shield, Trophy } from 'lucide-react';
import { leagueEdition, seasonLabel, type CalendarSeason } from '../../lib/season-utils';
import { NewsSectionTitle } from '../../components/news/NewsSectionTitle';
import { LeagueStandingsMobile } from '../../components/public/cms/league/LeagueStandingsMobile';
import { LeagueStandingsTable } from '../../components/public/cms/league/LeagueStandingsTable';
import type { StandingRow as Standing } from '../../components/public/cms/league/shared';
import { LeagueNextAndLive, LeagueResults, type LeagueMatch } from './LeagueMatches';
import { LeagueLeaders, type Leader } from './LeagueLeaders';
import { leaguePositionChanges } from '../../lib/league-position';

type Round = { id: string; number: number; name?: string | null };
type Snapshot = { standings: Standing[]; rounds: Round[]; matches: LeagueMatch[] };
function label(round: Round) { return round.name?.trim() || `${round.number}. kolo`; }
async function getList<T>(path: string, signal: AbortSignal): Promise<T[]> {
  const response = await fetch(`/api/backend${path}`, { signal, cache: 'no-store' });
  if (!response.ok) throw new Error('League request failed');
  const data: unknown = await response.json();
  if (!Array.isArray(data)) throw new Error('Invalid league response');
  return data as T[];
}
function Kpi({ icon: Icon, label: title, value }: { icon: typeof Trophy; label: string; value: string | number }) {
  return <div className="glass-premium rounded-xl px-4 py-3 text-center"><Icon size={16} className="mx-auto mb-2 text-primary-light" /><p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-white/75">{title}</p><p className="font-display mt-1 text-lg font-bold text-white sm:text-xl">{value}</p></div>;
}
function Pill({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return <button type="button" onClick={onClick} className={`shrink-0 rounded-full px-4 py-2 text-xs font-semibold uppercase tracking-wider transition ${active ? 'bg-primary text-white shadow-[0_0_20px_rgba(0,102,255,0.35)]' : 'glass-premium text-white/80 hover:text-white'}`}>{children}</button>;
}
export function LeagueClient({ seasons, initialId, initialStandings }: { seasons: CalendarSeason[]; initialId?: string; initialStandings: Standing[] }) {
  const [seasonId, setSeasonId] = useState(initialId);
  const [round, setRound] = useState<number | null>(null);
  const [snapshot, setSnapshot] = useState<Snapshot>({ standings: initialStandings, rounds: [], matches: [] });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [leaders, setLeaders] = useState<{ scorers: Leader[]; assists: Leader[] } | null>(null);
  const [leadersError, setLeadersError] = useState(false);
  const [leadersLoading, setLeadersLoading] = useState(false);
  const [previous, setPrevious] = useState<Standing[]>([]);
  const [ownClubId, setOwnClubId] = useState<string | undefined>();
  const season = seasons.find((item) => item.id === seasonId);
  const edition = leagueEdition(season);
  useEffect(() => {
    if (!edition) { setSnapshot({ standings: [], rounds: [], matches: [] }); setError(false); setLoading(false); return; }
    const controller = new AbortController();
    const id = encodeURIComponent(edition.id);
    setLoading(true); setError(false);
    Promise.all([
      getList<Standing>(`/statistics/standings?seasonId=${id}${round == null ? '' : `&upToRound=${round}`}`, controller.signal),
      getList<Round>(`/rounds?seasonId=${id}`, controller.signal),
      getList<LeagueMatch>(`/matches?seasonId=${id}`, controller.signal),
    ]).then(([standings, rounds, matches]) => setSnapshot({ standings, rounds, matches }))
      .catch(() => { if (!controller.signal.aborted) setError(true); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [edition?.id, round, attempt]);
  const maxRound = snapshot.matches.reduce((max, match) => match.status === 'FINISHED' ? Math.max(max, match.roundRel?.number ?? 0) : max, 0);
  const movementRound = round ?? maxRound;
  useEffect(() => {
    if (!edition || movementRound <= 1) { setPrevious([]); return; }
    const controller = new AbortController();
    setPrevious([]);
    getList<Standing>(`/statistics/standings?seasonId=${encodeURIComponent(edition.id)}&upToRound=${movementRound - 1}`, controller.signal).then(setPrevious).catch(() => { if (!controller.signal.aborted) console.warn('League previous standings unavailable'); });
    return () => controller.abort();
  }, [edition?.id, movementRound]);
  useEffect(() => {
    if (!edition) { setLeaders({ scorers: [], assists: [] }); setLeadersLoading(false); return; }
    const controller = new AbortController();
    const id = encodeURIComponent(edition.id);
    setLeadersLoading(true); setLeadersError(false);
    Promise.all([getList<Leader>(`/statistics/top-scorers?seasonId=${id}`, controller.signal), getList<Leader>(`/statistics/top-assists?seasonId=${id}`, controller.signal)]).then(([scorers, assists]) => setLeaders({ scorers, assists })).catch(() => { if (!controller.signal.aborted) setLeadersError(true); }).finally(() => { if (!controller.signal.aborted) setLeadersLoading(false); });
    return () => controller.abort();
  }, [edition?.id, attempt]);
  useEffect(() => {
    const controller = new AbortController();
    fetch('/api/backend/clubs/own', { signal: controller.signal }).then(async (response) => { if (!response.ok) throw new Error('Own club unavailable'); return response.json() as Promise<{ id?: string }>; }).then((club) => setOwnClubId(club?.id)).catch(() => { if (!controller.signal.aborted) console.warn('League own club unavailable'); });
    return () => controller.abort();
  }, []);
  const changes = previous.length && snapshot.standings.length ? leaguePositionChanges(snapshot.standings, previous) : undefined;
  const leader = snapshot.standings[0];
  return <div className="pb-20"><header className="relative overflow-hidden"><div className="absolute inset-0 bg-[image:var(--gradient-page-hero)]" /><div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(0,102,255,0.18),transparent_55%)]" /><div className="pointer-events-none absolute -left-24 top-0 h-72 w-72 rounded-full bg-primary/10 blur-3xl" /><div className="relative mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20 md:py-24"><div className="text-center"><p className="text-xs font-semibold uppercase tracking-[0.25em] text-primary-light sm:text-sm">Prvenstvo</p><h1 className="font-display mt-3 text-4xl font-bold tracking-tight text-white sm:text-5xl md:text-6xl">Liga</h1><p className="mx-auto mt-4 max-w-xl text-base text-white/80 sm:text-lg">{season ? seasonLabel(season) : 'Tabela, rezultati i statistike sezone.'}</p><div className="mx-auto mt-10 grid max-w-3xl grid-cols-2 gap-3 sm:grid-cols-4"><Kpi icon={Shield} label="Timova" value={snapshot.standings.length || '—'} /><Kpi icon={Calendar} label="Odigrano kola" value={maxRound || '—'} /><Kpi icon={Trophy} label="Lider" value={leader?.clubName ?? '—'} /><Kpi icon={Trophy} label="Bodovi lidera" value={leader?.points ?? '—'} /></div></div></div></header>
    <div className="mx-auto max-w-6xl space-y-14 px-4 pt-10 sm:px-6 sm:space-y-16"><div className="flex flex-col gap-4">{seasons.length > 1 && <div className="flex flex-wrap gap-2">{seasons.map((item) => <Pill key={item.id} active={item.id === seasonId} onClick={() => { setRound(null); setSeasonId(item.id); }}>{seasonLabel(item)}{item.isActive ? ' · aktivna' : ''}</Pill>)}</div>}{snapshot.rounds.length > 0 && <div className="-mx-1 flex flex-wrap items-center gap-2 overflow-x-auto px-1 pb-1"><span className="text-[10px] font-semibold uppercase tracking-[0.2em] text-white/75">Tabela:</span><Pill active={round == null} onClick={() => setRound(null)}>Ukupno</Pill>{snapshot.rounds.length > 8 ? <select value={round ?? ''} onChange={(event) => setRound(event.target.value ? Number(event.target.value) : null)} className="glass-premium rounded-full border-0 px-4 py-2 text-xs font-semibold uppercase tracking-wider text-white/80" aria-label="Prikaz tabele po kolu"><option value="">Ukupno</option>{snapshot.rounds.map((item) => <option key={item.id} value={item.number}>Do {label(item)}</option>)}</select> : snapshot.rounds.map((item) => <Pill key={item.id} active={round === item.number} onClick={() => setRound(item.number)}>Do {label(item)}</Pill>)}</div>}</div>
    <LeagueNextAndLive matches={snapshot.matches} />
    <section><NewsSectionTitle>{round ? `Tabela do ${round}. kola` : 'Ukupna tabela'}</NewsSectionTitle>{error ? <div role="alert" className="flex flex-col items-center gap-4 py-8 text-center"><p className="text-text-muted">Podatke nije moguće učitati. Provjerite vezu i pokušajte ponovo.</p><button type="button" onClick={() => setAttempt((value) => value + 1)} className="rounded-lg border border-border px-3 py-2 text-sm">Pokušaj ponovo</button></div> : loading ? <div className="h-64 animate-pulse rounded-2xl bg-slate-200/80" /> : <div className="border-gradient-club glass-premium overflow-hidden rounded-2xl"><LeagueStandingsMobile rows={snapshot.standings} positionChanges={changes} highlightClubId={ownClubId} /><div className="hidden overflow-x-auto lg:block"><LeagueStandingsTable rows={snapshot.standings} positionChanges={changes} highlightClubId={ownClubId} /></div>{snapshot.standings.length === 0 && <p className="p-6 text-center text-sm text-text-muted">Tabela još nije dostupna.</p>}</div>}</section>{loading ? <section><NewsSectionTitle>Rezultati</NewsSectionTitle><div className="h-48 animate-pulse rounded-2xl bg-slate-200/80" /></section> : <LeagueResults matches={snapshot.matches} />}{leadersLoading ? <div className="h-64 animate-pulse rounded-2xl bg-slate-200/80" /> : leadersError ? <div role="alert" className="text-center text-text-muted">Podatke nije moguće učitati. Provjerite vezu i pokušajte ponovo. <button type="button" className="underline" onClick={() => setAttempt((value) => value + 1)}>Pokušaj ponovo</button></div> : <LeagueLeaders scorers={leaders?.scorers ?? []} assists={leaders?.assists ?? []} />}</div></div>;
}
