'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { liveEventLabel, liveEventPeople, liveStatusLabel, liveStreamEmbedUrl, type LiveMatchData } from '../../../lib/live-match';
import { computeLiveClock, formatLiveClock } from '../../../lib/live-clock';
import { mediaUrl } from '../../../lib/media';
import { useLiveMatchRealtime } from './useLiveMatchRealtime';
import { LiveHalftimePanel } from './LiveHalftimePanel';
import { LivePrematchPanel } from './LivePrematchPanel';
import { LiveBroadcastStage } from './LiveBroadcastStage';
import { LiveEventToast } from './LiveEventToast';
import { usePublicLanguage } from '../../../components/public/PublicLanguageProvider';
import { localizeCmsValue } from '../../../lib/cms-localization';

function crestUrl(path?: string | null) {
  if (!path) return null;
  if (/^https?:\/\//i.test(path)) return path;
  return mediaUrl(path, 'medium') ?? null;
}

function Club({ name, crest, language }: { name?: string; crest?: string | null; language: 'bs' | 'en' }) {
  const image = crestUrl(crest);
  return (
    <div className="flex min-w-0 flex-1 flex-col items-center gap-3 text-center">
      {image ? <img src={image} alt="" className="h-16 w-16 rounded-full object-contain sm:h-20 sm:w-20" /> : <div aria-hidden="true" className="grid h-16 w-16 place-items-center rounded-full border border-white/15 bg-white/5 text-2xl font-bold text-white/75 sm:h-20 sm:w-20">{name?.slice(0, 1) ?? '—'}</div>}
      <span className="max-w-full truncate text-sm font-semibold sm:text-base">{name ?? (language === 'en' ? 'Club' : 'Klub')}</span>
    </div>
  );
}

function dateLabel(value: string, language: 'bs' | 'en') {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return language === 'en' ? 'Schedule unavailable' : 'Termin nije dostupan';
  return new Intl.DateTimeFormat(language === 'bs' ? 'bs-BA' : 'en-GB', { dateStyle: 'full', timeStyle: 'short' }).format(date);
}

export function LiveMatchClient({ initialMatch }: { initialMatch: LiveMatchData }) {
  const { language } = usePublicLanguage();
  const copy = language === 'en'
    ? { home: 'Home', away: 'Away', score: 'Score', connection: 'Live centre connected', connecting: 'Connecting to live centre… automatic refresh is enabled', scheduled: 'The match has not started yet.', halftime: 'Half-time', stale: 'Connection interrupted; showing the latest available data.', events: 'Match events', noEvents: 'No events yet. Match data refreshes automatically.', related: 'Related pages', matchDetails: 'Match details', standings: 'League table', penalties: 'Penalties' }
    : { home: 'Domaćin', away: 'Gost', score: 'Rezultat', connection: 'Veza s live centrom je aktivna', connecting: 'Povezivanje uživo… automatsko osvježavanje je uključeno', scheduled: 'Utakmica još nije počela.', halftime: 'Poluvrijeme', stale: 'Veza je privremeno prekinuta; prikazujemo posljednje dostupne podatke.', events: 'Tok utakmice', noEvents: 'Još nema događaja. Podaci se osvježavaju automatski.', related: 'Povezane stranice', matchDetails: 'Detalji utakmice', standings: 'Tabela lige', penalties: 'Penali' };
  const [match, setMatch] = useState(initialMatch);
  const [refreshError, setRefreshError] = useState(false);
  const [now, setNow] = useState(0);
  const realtimeConnected = useLiveMatchRealtime(initialMatch.id, setMatch, language);
  const isLive = match.status === 'LIVE' || match.status === 'HALFTIME';
  const streamUrl = liveStreamEmbedUrl(match.liveStreamUrl ?? match.youtubeUrl);
  const showStream = match.status === 'LIVE' && !!streamUrl;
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

  const events = [...(match.events ?? [])].reverse();
  if (match.status === 'SCHEDULED') return <main><LivePrematchPanel match={match} /></main>;
  if (showStream) return <LiveBroadcastStage match={match} refreshError={refreshError} />;
  return (
    <main className="relative min-h-[calc(100vh-4rem)] overflow-hidden bg-gradient-to-b from-slate-950 via-slate-900 to-black px-4 py-8 text-white sm:px-6 sm:py-12">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(0,102,255,0.14),transparent_55%)]" />
      <div className="relative mx-auto w-full max-w-3xl">
        <header className="mb-5 flex items-center justify-between gap-3">
          <Link href="/liga" className="rounded-full border border-white/10 px-4 py-2 text-sm text-white/75 transition hover:bg-white/10">← {language === 'en' ? 'League' : 'Liga'}</Link>
          <span className={`inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-bold uppercase tracking-wider ${isLive ? 'bg-red-600 text-white' : 'bg-white/10 text-white/75'}`}>
            {match.status === 'LIVE' && <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-white" />}
            {liveStatusLabel(match.status, language)}{match.status === 'LIVE' ? ` · ${match.matchPeriod === 'PENALTIES' ? 'PEN' : formatLiveClock(clock, match.minute ?? 0)}` : ''}
          </span>
        </header>
        <h1 className="sr-only">
          {`${match.homeClub?.name ?? copy.home} vs ${match.awayClub?.name ?? copy.away}`}
        </h1>
        <p role="status" className="mb-3 text-right text-xs text-white/75">
          {realtimeConnected ? copy.connection : copy.connecting}
        </p>

        <section className="overflow-hidden rounded-3xl border border-white/10 bg-white/5 shadow-2xl backdrop-blur-sm">
          {showStream && streamUrl && (
            <div className="aspect-video bg-black">
              <iframe title={`${language === 'en' ? 'Stream' : 'Prenos'}: ${match.homeClub?.name ?? copy.home} — ${match.awayClub?.name ?? copy.away}`} src={streamUrl} className="h-full w-full" allow="autoplay; encrypted-media; picture-in-picture" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" />
            </div>
          )}
          <div className="px-4 py-8 text-center sm:px-8 sm:py-10">
            <div className="flex items-center justify-center gap-3 sm:gap-8">
              <Club name={match.homeClub?.name} crest={match.homeClub?.crestPath ?? match.homeClub?.logoPath} language={language} />
              <div className="shrink-0 font-display text-4xl font-bold tabular-nums sm:text-6xl" aria-label={`${copy.score} ${match.homeScore}–${match.awayScore}`}>
                {match.homeScore ?? 0}<span className="mx-1 text-white/35">:</span>{match.awayScore ?? 0}
              </div>
              <Club name={match.awayClub?.name} crest={match.awayClub?.crestPath ?? match.awayClub?.logoPath} language={language} />
            </div>
            <p className="mt-6 text-sm text-white/75">{dateLabel(match.scheduledAt, language)}{match.venue ? ` · ${match.venue}` : ''}</p>
            {match.matchPeriod === 'PENALTIES' && <p className="mt-2 text-sm font-mono text-amber-200">{copy.penalties} {match.homeClub?.name ?? copy.home} {match.penaltyHomeScore ?? 0}:{match.penaltyAwayScore ?? 0} {match.awayClub?.name ?? copy.away}</p>}
            {clock && <p className="mt-2 text-xs text-white/75">{clock.periodLabel}</p>}
            {match.status === 'SCHEDULED' && <p className="mt-3 text-sm font-medium text-amber-300">{copy.scheduled}</p>}
            {match.status === 'HALFTIME' && <p className="mt-3 text-sm font-semibold text-amber-300">{copy.halftime}</p>}
            {refreshError && <p role="status" className="mt-4 text-xs text-amber-200/80">{copy.stale}</p>}
          </div>
        </section>

        {match.status === 'HALFTIME' && <LiveHalftimePanel match={match} />}

        {(isLive || events.length > 0) && (
          <section aria-labelledby="events-heading" className="mt-8">
            <h2 id="events-heading" className="mb-4 text-center text-xs font-semibold uppercase tracking-[0.25em] text-white/75">{copy.events}</h2>
            {events.length ? (
              <ol className="space-y-2">
                {events.map((event) => {
                  const people = liveEventPeople(event);
                  return <li key={event.id} className="flex items-start gap-3 rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-sm">
                    <span className="shrink-0 font-mono font-bold tabular-nums text-amber-300">{event.minute}′</span>
                    <div className="min-w-0"><p className="font-medium">{liveEventLabel(event.type, language)}</p>{people && <p className="mt-0.5 text-white/80">{people}</p>}{event.description && <p className="mt-0.5 text-white/75">{event.description}</p>}</div>
                  </li>;
                })}
              </ol>
            ) : <p className="rounded-2xl border border-dashed border-white/15 py-8 text-center text-sm text-white/75">{copy.noEvents}</p>}
          </section>
        )}

        {isLive && <LiveEventToast events={match.events} className="fixed bottom-24 left-1/2 z-30 w-[min(92vw,28rem)] -translate-x-1/2 text-center" />}

        <nav aria-label={copy.related} className="mt-8 flex flex-wrap justify-center gap-3">
          <Link href={`/utakmice/${encodeURIComponent(match.id)}`} className="rounded-full bg-white/10 px-5 py-2.5 text-sm transition hover:bg-white/20">{copy.matchDetails}</Link>
          <Link href="/liga" className="rounded-full bg-white/10 px-5 py-2.5 text-sm transition hover:bg-white/20">{copy.standings}</Link>
        </nav>
      </div>
    </main>
  );
}
