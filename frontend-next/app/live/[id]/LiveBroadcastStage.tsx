'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { buildLiveStats, type LiveStatsItem } from '../../../lib/live-stats';
import { computeLiveClock, formatLiveClock } from '../../../lib/live-clock';
import { liveStreamEmbedUrl, type LiveMatchData } from '../../../lib/live-match';
import { LiveEventToast } from './LiveEventToast';
import { usePublicLanguage } from '../../../components/public/PublicLanguageProvider';
import { LiveHalftimePanel } from './LiveHalftimePanel';
import { mediaUrl } from '../../../lib/media';

function StatsCard({ item, language }: { item: LiveStatsItem; language: 'bs' | 'en' }) {
  if (item.kind === 'comparison') return (
    <aside aria-live="polite" className="pointer-events-none w-full max-w-sm rounded-xl border border-white/15 bg-black/85 px-5 py-4 text-white shadow-2xl backdrop-blur-md">
      <div className="grid grid-cols-[1fr_auto_1fr] items-start gap-3"><p className="truncate text-sm font-semibold">{item.awayClub}</p><p className="text-center text-[10px] font-bold uppercase tracking-widest text-amber-300">{item.label}</p><p className="truncate text-right text-sm font-semibold">{item.homeClub}</p></div>
      <div className="mt-3 grid grid-cols-[1fr_auto_1fr] items-center gap-3"><p className="font-display text-4xl font-bold tabular-nums">{item.away}</p><span className="text-white/30">–</span><p className="text-right font-display text-4xl font-bold tabular-nums">{item.home}</p></div>
    </aside>
  );
  return (
    <aside aria-live="polite" className="pointer-events-none w-full max-w-md rounded-xl border border-white/15 bg-black/85 px-5 py-4 text-white shadow-2xl backdrop-blur-md">
      <p className="mb-3 text-center text-[10px] font-bold uppercase tracking-widest text-amber-300">{item.label}</p>
      <div className="grid grid-cols-2 gap-4">
        {([['away', item.awayClub, item.away], ['home', item.homeClub, item.home]] as const).map(([side, name, players]) => <div key={side}>
          <p className={`mb-2 truncate text-sm font-semibold ${side === 'home' ? 'text-right' : ''}`}>{name}</p>
          {players.length ? <ul className={`space-y-1 ${side === 'home' ? 'text-right' : ''}`}>{players.map((player, index) => <li key={`${player.name}-${player.minute}-${index}`} className="text-xs">{player.name} <span className="font-mono text-amber-300">({player.ownGoal ? `${language === 'en' ? 'Own goal ' : 'Autogol '}` : ''}{player.minute}′)</span></li>)}</ul> : <p className="text-xs text-white/40">—</p>}
        </div>)}
      </div>
    </aside>
  );
}

function randomBetween(min: number, max: number) { return min + Math.random() * (max - min); }

function useRotatingStat(items: LiveStatsItem[]) {
  const [active, setActive] = useState<LiveStatsItem | null>(null);
  useEffect(() => {
    if (!items.length) { setActive(null); return; }
    let timer: number | undefined;
    let visibleTimer: number | undefined;
    let currentId: string | undefined;
    const show = () => {
      const candidates = items.filter((item) => item.id !== currentId);
      const pool = candidates.length ? candidates : items;
      const next = pool[Math.floor(Math.random() * pool.length)];
      currentId = next.id;
      setActive(next);
      visibleTimer = window.setTimeout(() => {
        setActive(null);
        timer = window.setTimeout(show, randomBetween(120_000, 240_000));
      }, randomBetween(8_000, 12_000));
    };
    timer = window.setTimeout(show, randomBetween(45_000, 90_000));
    return () => { window.clearTimeout(timer); window.clearTimeout(visibleTimer); };
  }, [items]);
  return active;
}

export function LiveBroadcastStage({ match, refreshError }: { match: LiveMatchData; refreshError?: boolean }) {
  const { language } = usePublicLanguage();
  const copy = language === 'en'
    ? { home: 'Home', away: 'Away', stream: 'Live', unavailable: 'The stream is currently unavailable.', stale: 'Showing the latest available data', collapse: 'Collapse scoreboard', expand: 'Expand scoreboard', halftime: 'BREAK', penalties: 'PEN', details: 'Match details' }
    : { home: 'Domaćin', away: 'Gost', stream: 'Uživo', unavailable: 'Prijenos trenutno nije dostupan.', stale: 'Prikazujemo posljednje dostupne podatke', collapse: 'Smanji semafor', expand: 'Proširi semafor', halftime: 'PAUZA', penalties: 'PEN', details: 'Detalji utakmice' };
  const [expanded, setExpanded] = useState(false);
  const [now, setNow] = useState(0);
  useEffect(() => {
    setNow(Date.now());
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);
  const clock = now ? computeLiveClock(match, now, language) : null;
  const penalties = match.matchPeriod === 'PENALTIES';
  const stats = useMemo(() => buildLiveStats(match, language), [language, match.events, match.homeClubId, match.awayClubId, match.homeClub?.name, match.awayClub?.name]);
  const activeStat = useRotatingStat(stats);
  const safeUrl = liveStreamEmbedUrl(match.liveStreamUrl ?? match.youtubeUrl);
  const playerUrl = safeUrl ? `${safeUrl}&controls=1&mute=1&rel=0` : null;
  const isHalftime = match.status === 'HALFTIME';
  const crest = (club: LiveMatchData['homeClub']) => {
    const path = club?.crestPath ?? club?.logoPath;
    const size = expanded ? 'h-16 w-16' : 'h-10 w-10';
    return path ? <img src={mediaUrl(path, 'medium')} loading="lazy" decoding="async" alt={club?.name ?? ''} className={`${size} object-contain bg-white/10 text-white`} /> : <span aria-hidden="true" className={`${size} flex items-center justify-center rounded-full bg-white/10 text-xs font-bold text-white`}>{club?.name?.slice(0, 2).toUpperCase() ?? 'FK'}</span>;
  };

  return (
    <main className="relative min-h-[100dvh] w-full bg-black text-white">
      {!isHalftime && (playerUrl ? <iframe title={`${copy.stream}: ${match.homeClub?.name ?? copy.home} — ${match.awayClub?.name ?? copy.away}`} src={playerUrl} className="absolute inset-0 h-full w-full border-0" allow="autoplay; encrypted-media; picture-in-picture" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" /> : <p role="status" className="absolute inset-x-0 top-1/3 z-0 px-4 text-center text-sm text-white">{language === 'en' ? 'Live stream unavailable. Please check the YouTube link.' : 'Prijenos nije dostupan. Provjerite YouTube link.'}</p>)}
      {isHalftime ? <LiveHalftimePanel match={match} /> : <>
        <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-2/5 bg-gradient-to-t from-black/50 to-transparent" />
        {refreshError && <p role="status" className="absolute right-3 top-3 z-20 rounded-full bg-black/75 px-3 py-1.5 text-xs text-amber-100">{copy.stale}</p>}
        <div className="absolute left-0 top-0 z-20 p-2 sm:p-3 landscape:p-2"><button type="button" aria-expanded={expanded} aria-label={expanded ? copy.collapse : copy.expand} onClick={() => setExpanded((value) => !value)} className={`pointer-events-auto cursor-pointer border border-white/10 bg-black/80 backdrop-blur-md ${expanded ? 'w-[min(100%,40rem)] rounded-xl shadow-2xl sm:w-[40rem] landscape:max-w-[32rem]' : 'w-[min(100%,23rem)] rounded-lg shadow-xl sm:w-96 landscape:w-[21rem] landscape:rounded-md'}`}>
          <div className={`flex items-center ${expanded ? 'gap-3 px-4 py-[0.41rem] landscape:px-3' : 'gap-2 px-3 py-[0.38rem] landscape:gap-1.5 landscape:px-2.5 landscape:py-[0.36rem]'}`}>
            {crest(match.awayClub)}<p className={`min-w-0 flex-1 truncate text-left font-semibold text-white ${expanded ? 'text-base landscape:text-sm' : 'text-sm landscape:text-xs'}`}>{match.awayClub?.name ?? 'Gost'}</p>
            <div className="shrink-0 text-center"><p className={`font-display font-bold tabular-nums text-white ${expanded ? 'text-4xl landscape:text-3xl' : 'text-2xl landscape:text-xl'}`}>{match.awayScore ?? 0}<span className="mx-0.5 text-white/75">{expanded ? ':' : '-'}</span>{match.homeScore ?? 0}</p><p className={`font-mono tabular-nums text-amber-300 ${expanded ? 'text-lg landscape:text-base' : 'text-base landscape:text-sm'}`}>{penalties ? 'PEN' : formatLiveClock(clock, match.minute ?? 0)}</p>{penalties && <p className="font-mono text-xs tabular-nums text-amber-300/80">pen {match.penaltyAwayScore ?? 0}:{match.penaltyHomeScore ?? 0}</p>}{expanded && clock && !penalties && <p className="text-xs text-white/75">{clock.periodLabel}</p>}</div>
            <p className={`min-w-0 flex-1 truncate text-right font-semibold text-white ${expanded ? 'text-base landscape:text-sm' : 'text-sm landscape:text-xs'}`}>{match.homeClub?.name ?? 'Domaćin'}</p>{crest(match.homeClub)}
          </div></button></div>
        {activeStat && <div className="pointer-events-none absolute bottom-4 left-4 z-20 max-w-[min(92vw,24rem)] landscape:bottom-3 landscape:left-3 landscape:max-w-[20rem]"><StatsCard item={activeStat} language={language} /></div>}
        <LiveEventToast events={match.events} className="absolute inset-x-0 bottom-24 z-30 flex justify-center px-4 landscape:bottom-16" />
      </>}
      <Link href={`/utakmice/${encodeURIComponent(match.id)}`} className="absolute bottom-4 right-4 z-20 rounded-full bg-white/15 px-3 py-1.5 text-xs text-white backdrop-blur hover:bg-white/25 sm:px-4 sm:py-2 sm:text-sm landscape:bottom-3 landscape:right-3">Utakmica</Link>
    </main>
  );
}
