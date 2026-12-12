'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { type LiveMatchData } from '../../../lib/live-match';
import { computeLiveClock } from '../../../lib/live-clock';
import { mediaUrl } from '../../../lib/media';
import { useLiveMatchRealtime } from './useLiveMatchRealtime';
import { LivePrematchPanel } from './LivePrematchPanel';
import { LiveBroadcastStage } from './LiveBroadcastStage';
import { LiveCenterShell } from './LiveCenterShell';
import { usePublicLanguage } from '../../../components/public/PublicLanguageProvider';
import { localizeCmsValue } from '../../../lib/cms-localization';

function Crest({ club }: { club: LiveMatchData['homeClub'] }) {
  const path = club?.crestPath ?? club?.logoPath;
  return path ? <img loading="lazy" decoding="async" src={mediaUrl(path, 'thumb')} alt={club?.name ?? ''} className="h-10 w-10 object-contain" /> : <div aria-hidden="true" className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10 text-xs font-bold text-primary">{club?.name?.slice(0, 2).toUpperCase() ?? 'FK'}</div>;
}

export function LiveMatchClient({ initialMatch }: { initialMatch: LiveMatchData }) {
  const { language } = usePublicLanguage();
  const [match, setMatch] = useState(initialMatch);
  const [refreshError, setRefreshError] = useState(false);
  const [now, setNow] = useState(0);
  const realtimeConnected = useLiveMatchRealtime(initialMatch.id, setMatch, language);
  const isLive = match.status === 'LIVE' || match.status === 'HALFTIME';
  const showStream = isLive && Boolean(match.liveStreamUrl);
  useEffect(() => {
    if (match.status !== 'LIVE') return;
    setNow(Date.now());
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [match.clockStartedAt, match.matchPeriod, match.status]);
  const clock = now ? computeLiveClock(match, now, language) : null;

  const refresh = useCallback(async () => {
    try {
      const response = await fetch(`/api/backend/matches/${encodeURIComponent(initialMatch.id)}`, { cache: 'no-store' });
      if (!response.ok) throw new Error('Refresh failed');
      const updated = localizeCmsValue(await response.json(), language) as LiveMatchData;
      setMatch(updated);
      setRefreshError(false);
    } catch {
      setRefreshError(true);
    }
  }, [initialMatch.id, language]);

  useEffect(() => {
    if (match.status === 'FINISHED') return;
    const interval = window.setInterval(refresh, realtimeConnected ? 60_000 : isLive ? 5_000 : 30_000);
    return () => window.clearInterval(interval);
  }, [isLive, match.status, realtimeConnected, refresh]);

  if (match.status === 'SCHEDULED') return <main><LivePrematchPanel match={match} /></main>;
  if (showStream) return <LiveBroadcastStage match={match} refreshError={refreshError} />;
  if (isLive) return <LiveCenterShell match={match} clock={clock} refreshError={refreshError} />;
  const status = ({ SCHEDULED: 'Zakazana', LIVE: 'Uživo', HALFTIME: 'Pauza', FINISHED: 'Završena', POSTPONED: 'Odgođena', CANCELLED: 'Otkazana' } as Record<string, string>)[match.status] ?? match.status;
  return <main className="relative flex min-h-dvh flex-col items-center justify-center gap-6 bg-gradient-to-b from-slate-950 via-slate-900 to-black p-8 text-center text-white">
    <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(0,102,255,0.12),transparent_55%)]" />
    <h1 className="sr-only">{match.homeClub?.name} — {match.awayClub?.name}</h1>
    <div className="relative w-full max-w-md overflow-hidden rounded-3xl border border-white/10 bg-white/5 px-6 py-10 backdrop-blur-sm"><p className="text-[10px] font-bold uppercase tracking-[0.25em] text-white/75">{status}</p><div className="mt-6 flex items-center justify-center gap-4"><Crest club={match.homeClub} /><span className="font-display text-2xl font-bold tabular-nums">{match.homeScore ?? 0}:{match.awayScore ?? 0}</span><Crest club={match.awayClub} /></div><p className="mt-4 text-sm text-white/80">{match.homeClub?.name} — {match.awayClub?.name}</p><p className="mt-2 text-sm text-white/75">{language === 'en' ? 'The match is not currently live.' : 'Utakmica trenutno nije uživo.'}</p></div>
    <div className="relative flex flex-wrap justify-center gap-3"><Link href={`/utakmice/${encodeURIComponent(match.id)}`} className="rounded-full bg-white/10 px-5 py-2.5 text-sm hover:bg-white/20">Detalji utakmice</Link><Link href="/liga" className="rounded-full bg-white/10 px-5 py-2.5 text-sm hover:bg-white/20">Liga</Link></div>
  </main>;
}
