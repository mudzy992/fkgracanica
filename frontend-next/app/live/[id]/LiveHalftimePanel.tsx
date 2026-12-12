'use client';

import { useEffect, useState } from 'react';
import type { LiveMatchData } from '../../../lib/live-match';
import { mediaUrl } from '../../../lib/media';
import { SponsorMarquee } from './SponsorMarquee';
import { LivePrematchAudio } from './LivePrematchAudio';
import { usePublicLanguage } from '../../../components/public/PublicLanguageProvider';
import { localizeCmsValue } from '../../../lib/cms-localization';

type TeamStats = {
  goals: number;
  shots: number;
  shotsOn: number;
  corners: number;
  fouls: number;
  yellowCards: number;
  redCards: number;
};
type MatchOverview = { team: { home: TeamStats; away: TeamStats } };
type Sponsor = { id: string; name: string; logoPath?: string | null; url?: string | null };
const EMPTY: TeamStats = { goals: 0, shots: 0, shotsOn: 0, corners: 0, fouls: 0, yellowCards: 0, redCards: 0 };
const ROWS: Array<[keyof TeamStats, string, string]> = [
  ['goals', 'Golovi', 'Goals'], ['shots', 'Udarci', 'Shots'], ['shotsOn', 'U okvir', 'On target'], ['corners', 'Korneri', 'Corners'],
  ['fouls', 'Prekršaji', 'Fouls'], ['yellowCards', 'Žuti kartoni', 'Yellow cards'], ['redCards', 'Crveni kartoni', 'Red cards'],
];


export function LiveHalftimePanel({ match, compact = false }: { match: LiveMatchData; compact?: boolean }) {
  const { language } = usePublicLanguage();
  const [overview, setOverview] = useState<MatchOverview | null>(null);
  const [sponsors, setSponsors] = useState<Sponsor[]>([]);
  const [audioUrl, setAudioUrl] = useState('');
  const [loading, setLoading] = useState(true);
  const showStats = !match.liveBreak || match.liveBreak === 'REGULAR_HT' || match.liveBreak === 'ET_HT' || match.liveBreak === 'NONE';
  const heading = match.liveBreak === 'ET_HT' ? 'Pauza produžetaka' : match.liveBreak === 'POST_REGULATION' ? 'Neriješeno — čeka se odluka' : match.liveBreak === 'POST_EXTRA' ? 'Neriješeno — penali uskoro' : 'Poluvrijeme';

  useEffect(() => {
    let active = true;
    setLoading(true);
    Promise.allSettled([
      showStats ? fetch(`/api/backend/statistics/matches/${encodeURIComponent(match.id)}/overview`, { cache: 'no-store' }).then((response) => response.ok ? response.json() as Promise<MatchOverview> : null) : Promise.resolve(null),
      fetch('/api/backend/sponsors', { cache: 'no-store' }).then((response) => response.ok ? response.json() as Promise<Sponsor[]> : []),
      fetch('/api/backend/settings/public', { cache: 'no-store' }).then((response) => response.ok ? response.json() as Promise<Record<string, string>> : {} as Record<string, string>).catch(() => ({} as Record<string, string>)),
    ]).then(([statsResult, sponsorsResult, settingsResult]) => {
      if (!active) return;
      setOverview(statsResult.status === 'fulfilled' ? statsResult.value : null);
      const items = sponsorsResult.status === 'fulfilled' ? sponsorsResult.value : [];
      setSponsors(Array.isArray(items) ? localizeCmsValue(items, language) as Sponsor[] : []);
      setAudioUrl(settingsResult.status === 'fulfilled' ? settingsResult.value?.['live.prematchAudioUrl'] ?? '' : '');
      setLoading(false);
    });
    return () => { active = false; };
  }, [language, match.id, showStats]);

  const home = overview?.team?.home ?? EMPTY;
  const away = overview?.team?.away ?? EMPTY;
  const hasStats = (home.shots ?? 0) + (away.shots ?? 0) + (home.corners ?? 0) + (away.corners ?? 0) + (home.fouls ?? 0) + (away.fouls ?? 0) + (home.yellowCards ?? 0) + (away.yellowCards ?? 0) + (home.redCards ?? 0) + (away.redCards ?? 0) + (home.goals ?? 0) + (away.goals ?? 0) > 0;
  const crest = (club: LiveMatchData['homeClub']) => {
    const path = club?.crestPath ?? club?.logoPath;
    return path ? <img src={mediaUrl(path, 'medium')} alt={club?.name ?? ''} loading="lazy" decoding="async" className="h-16 w-16 object-contain" /> : <span aria-hidden="true" className="flex h-16 w-16 items-center justify-center rounded-full bg-primary/10 text-xs font-bold text-primary">{club?.name?.slice(0, 2).toUpperCase() ?? 'FK'}</span>;
  };
  return <div className={compact ? 'space-y-6' : 'absolute inset-0 z-10 flex flex-col overflow-y-auto bg-gradient-to-b from-slate-950 via-slate-900 to-black px-4 py-6 sm:px-8 sm:py-10'}>
    <LivePrematchAudio url={audioUrl} />
    {!compact && <div className="mx-auto w-full max-w-3xl text-center"><span className="rounded bg-amber-500 px-3 py-1 text-xs font-bold uppercase tracking-wider text-black">{heading}</span><div className="mt-6 flex items-center justify-center gap-4 sm:gap-8"><div className="flex min-w-0 flex-1 flex-col items-center gap-2">{crest(match.homeClub)}<span className="truncate text-sm font-semibold text-white">{match.homeClub?.name}</span></div><div className="font-display text-4xl font-bold tabular-nums text-white sm:text-5xl">{match.homeScore}<span className="mx-1 text-white/75">:</span>{match.awayScore}</div><div className="flex min-w-0 flex-1 flex-col items-center gap-2">{crest(match.awayClub)}<span className="truncate text-sm font-semibold text-white">{match.awayClub?.name}</span></div></div></div>}
    <div className={compact ? 'space-y-6' : 'mx-auto w-full max-w-3xl flex-1 space-y-8'}><section><h2 className="mb-4 text-center text-xs font-semibold uppercase tracking-[0.2em] text-amber-300/80">Naši partneri</h2>{loading ? <div className="h-24 animate-pulse rounded-xl bg-white/5" /> : sponsors.length ? <div className="space-y-3"><SponsorMarquee sponsors={sponsors.slice(0, Math.ceil(sponsors.length / 2))} /><SponsorMarquee sponsors={sponsors.slice(Math.ceil(sponsors.length / 2))} reverse /></div> : <p className="text-center text-sm text-white/75">Nema sponzora.</p>}</section>
    {showStats && <section><h2 className="mb-4 text-center text-xs font-semibold uppercase tracking-[0.2em] text-white/75">{match.liveBreak === 'ET_HT' ? 'Statistika — produžeci' : 'Statistika — 1. poluvrijeme'}</h2>{loading ? <div className="h-40 animate-pulse rounded-xl bg-white/5" /> : !overview || !hasStats ? <p className="text-center text-sm text-white/75">Statistika 1. poluvremena nije dostupna.</p> : <div className="space-y-3 rounded-xl border border-white/10 bg-white/5 p-4 backdrop-blur-sm sm:p-5"><div className="grid grid-cols-3 text-xs font-medium text-white/80"><span className="truncate text-right">{match.homeClub?.name ?? 'Domaći'}</span><span className="text-center">1. poluvrijeme</span><span className="truncate">{match.awayClub?.name ?? 'Gosti'}</span></div>{ROWS.filter(([key]) => key !== 'redCards' || (home.redCards ?? 0) + (away.redCards ?? 0) > 0).map(([key, label]) => { const h = home[key] ?? 0; const a = away[key] ?? 0; const pct = h + a > 0 ? Math.round(h / (h + a) * 100) : 50; return <div key={key} className="space-y-1.5"><div className="grid grid-cols-3 text-sm"><span className="text-right font-semibold tabular-nums text-white">{h}</span><span className="text-center text-white/75">{label === 'Žuti kartoni' ? 'Žuti' : label === 'Crveni kartoni' ? 'Crveni' : label}</span><span className="font-semibold tabular-nums text-white">{a}</span></div><div className="flex h-2 overflow-hidden rounded-full bg-white/10"><div className="bg-amber-400 transition-all" style={{ width: `${pct}%` }} /><div className="bg-white/25 transition-all" style={{ width: `${100 - pct}%` }} /></div></div>; })}</div>}</section>}</div>
  </div>;
}
