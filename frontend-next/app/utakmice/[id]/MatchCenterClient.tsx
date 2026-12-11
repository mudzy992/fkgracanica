'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { Radio, Mic2, CheckCircle2 } from 'lucide-react';
import { computeLiveClock, formatLiveClock } from '../../../lib/live-clock';
import { liveStatusLabel, type LiveMatchData } from '../../../lib/live-match';
import type { MatchStatisticsOverview, RelatedMatchNewsItem } from '../../../lib/match-center';
import { mediaUrl } from '../../../lib/media';
import { usePublicLanguage } from '../../../components/public/PublicLanguageProvider';
import { useLiveMatchRealtime } from '../../live/[id]/useLiveMatchRealtime';
import {
  MatchEventsAndCommentarySection,
  MatchHighlightsSection,
  MatchLineupSection,
  MatchRelatedNewsSection,
  MatchStatisticsSection,
} from './MatchCenterSections';

interface AuthMePayload {
  permissions?: string[];
}

function crestSrc(path?: string | null): string | null {
  if (!path) return null;
  if (/^https?:\/\//i.test(path)) return path;
  return mediaUrl(path, 'medium') ?? null;
}

function ClubSide({
  club,
  fallback,
  align,
}: {
  club?: LiveMatchData['homeClub'];
  fallback: string;
  align: 'end' | 'start';
}) {
  const crest = crestSrc(club?.crestPath ?? club?.logoPath);
  const name = club?.name ?? fallback;
  return (
    <div
      className={`flex min-w-0 flex-1 flex-col items-center gap-2 ${
        align === 'end' ? 'sm:items-end sm:text-right' : 'sm:items-start sm:text-left'
      }`}
    >
      {crest ? (
        <img src={crest} alt={name} loading="lazy" decoding="async" className="h-24 w-24 object-contain" />
      ) : (
        <div
          aria-hidden="true"
          className="flex h-24 w-24 items-center justify-center rounded-full bg-primary/10 text-xs font-bold text-primary"
        >
          {name.slice(0, 2).toUpperCase()}
        </div>
      )}
      {club?.slug ? (
        <Link
          href={`/klub/${encodeURIComponent(club.slug)}`}
          className="max-w-full truncate text-center text-base font-bold text-white hover:text-primary-light sm:text-lg"
        >
          {name}
        </Link>
      ) : (
        <p className="max-w-full truncate text-center text-base font-bold text-white sm:text-lg">{name}</p>
      )}
    </div>
  );
}

export function MatchCenterClient({
  initialMatch,
  initialStats,
  relatedNews,
  dateLabels,
}: {
  initialMatch: LiveMatchData;
  initialStats: MatchStatisticsOverview | null;
  relatedNews: RelatedMatchNewsItem[];
  dateLabels: { bs: string; en: string };
}) {
  const { language } = usePublicLanguage();
  const [match, setMatch] = useState<LiveMatchData>(initialMatch);
  const [stats, setStats] = useState<MatchStatisticsOverview | null>(initialStats);
  const [permissions, setPermissions] = useState<string[]>([]);
  const [approving, setApproving] = useState(false);
  const [approvalError, setApprovalError] = useState<string | null>(null);
  const [now, setNow] = useState(0);

  const isLive = match.status === 'LIVE' || match.status === 'HALFTIME';
  const realtimeEnabled = match.status !== 'FINISHED';
  const connected = useLiveMatchRealtime(match.id, setMatch, language, { enabled: realtimeEnabled });

  useEffect(() => {
    if (match.status !== 'LIVE') return undefined;
    setNow(Date.now());
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [match.clockStartedAt, match.matchPeriod, match.status]);

  useEffect(() => {
    let active = true;
    fetch('/api/auth/me', { credentials: 'same-origin', cache: 'no-store' })
      .then((res) => (res.ok ? (res.json() as Promise<AuthMePayload>) : null))
      .then((payload) => {
        if (active && Array.isArray(payload?.permissions)) setPermissions(payload.permissions);
      })
      .catch(() => { /* Anonymous public visitor; no admin controls shown. */ });
    return () => {
      active = false;
    };
  }, []);

  const refreshStats = useCallback(async () => {
    try {
      const res = await fetch(`/api/backend/statistics/matches/${encodeURIComponent(match.id)}/overview`, {
        cache: 'no-store',
      });
      if (res.ok) setStats((await res.json()) as MatchStatisticsOverview);
    } catch { /* Keep previous statistics snapshot on transient errors. */ }
  }, [match.id]);

  const eventsCount = match.events?.length ?? 0;
  useEffect(() => {
    if (isLive && eventsCount > (initialMatch.events?.length ?? 0)) {
      void refreshStats();
    }
  }, [eventsCount, initialMatch.events?.length, isLive, refreshStats]);

  const canApprove = permissions.includes('live.approve');
  const canCommentate = permissions.includes('live.manage');

  async function handleApproveReport() {
    setApproving(true);
    setApprovalError(null);
    try {
      const res = await fetch(`/api/backend/live/matches/${encodeURIComponent(match.id)}/approve`, {
        method: 'POST',
        credentials: 'same-origin',
      });
      if (!res.ok) throw new Error('Approval failed');
      const updated = (await res.json()) as Partial<LiveMatchData>;
      setMatch((current) => ({ ...current, ...updated, reportStatus: updated.reportStatus ?? 'APPROVED' }));
    } catch {
      setApprovalError(
        language === 'en'
          ? 'Could not approve the match report. Please try again.'
          : 'Odobravanje izvještaja nije uspjelo. Pokušajte ponovo.',
      );
    } finally {
      setApproving(false);
    }
  }

  const clock = now && match.status === 'LIVE' ? computeLiveClock(match, now, language) : null;
  const viteStatus = ({ SCHEDULED: 'Zakazana', LIVE: 'Uživo', HALFTIME: 'Pauza', FINISHED: 'Završena', POSTPONED: 'Odgođena', CANCELLED: 'Otkazana' } as Record<string, string>)[match.status] ?? match.status;
  const meta = [dateLabels[language], match.venue].filter(Boolean).join(' · ');

  return (
    <div className="pb-16 sm:pb-20">
      <div className="mx-auto w-full px-4 sm:px-6 max-w-4xl py-8 sm:py-10 md:py-12">
        {canApprove && match.reportStatus === 'PENDING_APPROVAL' && (
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-sm">
            <div className="flex items-center gap-2 text-amber-200">
              <CheckCircle2 size={16} />
              <span>
                {language === 'en'
                  ? 'Live match report is awaiting moderator approval.'
                  : 'Live izvještaj čeka moderatorsko odobrenje.'}
              </span>
            </div>
            <button
              type="button"
              onClick={() => void handleApproveReport()}
              disabled={approving}
              className="rounded-lg bg-primary px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-primary/90 disabled:opacity-60"
            >
              {approving
                ? (language === 'en' ? 'Approving…' : 'Odobravam…')
                : (language === 'en' ? 'Approve report' : 'Odobri izvještaj')}
            </button>
            {approvalError && <p className="w-full text-xs text-red-400">{approvalError}</p>}
          </div>
        )}

        {canCommentate &&
          match.status === 'FINISHED' &&
          (!match.reportStatus || match.reportStatus === 'DRAFT' || match.reportStatus === 'PENDING_APPROVAL') && (
            <div className="mb-4 rounded-2xl border border-primary/30 bg-primary/10 px-4 py-3 text-sm">
              <span className="text-text-muted">
                {language === 'en' ? 'Match report: ' : 'Izvještaj utakmice: '}
              </span>
              <Link href="/admin/live" className="font-semibold text-primary-light hover:underline">
                {match.reportStatus === 'PENDING_APPROVAL'
                  ? (language === 'en' ? 'Edit report in live desk' : 'Uredi izvještaj u live pultu')
                  : (language === 'en' ? 'Open live desk report' : 'Kreiraj izvještaj u live pultu')}
              </Link>
            </div>
          )}

        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Link href="/liga" className="rounded-full border border-border px-3.5 py-1.5 text-xs font-medium text-text-muted hover:text-text">
              ← {language === 'en' ? 'League' : 'Liga'}
            </Link>
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold uppercase tracking-wider ${
                isLive ? 'bg-red-600 text-white' : 'border border-border bg-surface text-text-muted'
              }`}
            >
              {match.status === 'LIVE' && <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-white" />}
              {liveStatusLabel(match.status, language)}
              {match.status === 'LIVE'
                ? ` · ${match.matchPeriod === 'PENALTIES' ? 'PEN' : formatLiveClock(clock, match.minute ?? 0)}`
                : ''}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Link
              href={`/live/${encodeURIComponent(match.id)}`}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
                isLive
                  ? 'bg-primary text-white hover:bg-primary/90'
                  : 'border border-border bg-surface text-text hover:border-primary/50'
              }`}
            >
              <Radio size={14} />
              {isLive
                ? (language === 'en' ? 'Live centre' : 'Live centar')
                : (language === 'en' ? 'Live view' : 'Live prikaz')}
            </Link>
            {canCommentate && (
              <Link
                href="/admin/live"
                className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface px-3.5 py-1.5 text-xs font-semibold text-text hover:border-primary/50"
              >
                <Mic2 size={14} />
                {language === 'en' ? 'Commentator' : 'Komentator'}
              </Link>
            )}
          </div>
        </div>

        <section
          aria-live="polite"
          className="relative overflow-hidden rounded-3xl border border-white/10"
        >
          <div className="absolute inset-0 bg-[image:var(--gradient-page-hero)]" />
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(0,102,255,0.2),transparent_60%)]" />
          <div className="pointer-events-none absolute -left-16 top-0 h-48 w-48 rounded-full bg-primary/15 blur-3xl" />
          <div className="pointer-events-none absolute -right-16 bottom-0 h-48 w-48 rounded-full bg-primary/10 blur-3xl" />
          <div className="relative px-5 py-8 text-center sm:px-10 sm:py-12">
          <h1 className="sr-only">
            {`${match.homeClub?.name ?? (language === 'en' ? 'Home' : 'Domaćin')} vs ${match.awayClub?.name ?? (language === 'en' ? 'Away' : 'Gost')}`}
          </h1>
          <div className="mb-5 flex flex-wrap items-center justify-center gap-2">{isLive ? <span className="inline-flex items-center gap-1.5 rounded-full bg-danger/90 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.2em] text-white animate-pulse-soft"><span className="h-1.5 w-1.5 rounded-full bg-white" />Uživo</span> : <span className="rounded-full bg-white/10 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.2em] text-white/80">{viteStatus}</span>}</div>
          {meta && <p className="text-sm text-white/75">{meta}</p>}
          <div className="mt-5 flex flex-col items-center gap-5 sm:mt-6 sm:flex-row sm:justify-center sm:gap-6 lg:gap-10">
            <ClubSide club={match.homeClub} fallback={language === 'en' ? 'Home' : 'Domaćin'} align="end" />
            <div className="shrink-0">
              <p className="font-display text-5xl font-bold tabular-nums text-white sm:text-6xl md:text-7xl">
                {match.homeScore ?? 0}
                <span className="mx-1 text-white/35 sm:mx-2">:</span>
                {match.awayScore ?? 0}
              </p>
              {match.matchPeriod === 'PENALTIES' && (
                <p className="mt-2 font-mono text-xs text-amber-200">
                  {language === 'en' ? 'Penalties' : 'Penali'} {match.penaltyHomeScore ?? 0}:{match.penaltyAwayScore ?? 0}
                </p>
              )}
              {clock && <p className="mt-1 text-xs text-white/75">{clock.periodLabel}</p>}
            </div>
            <ClubSide club={match.awayClub} fallback={language === 'en' ? 'Away' : 'Gost'} align="start" />
          </div>
          {realtimeEnabled && (
            <p role="status" className="mt-5 text-[11px] text-white/75">
              {connected
                ? (language === 'en' ? 'Connected to live updates (/realtime)' : 'Povezano na prijenos uživo (/realtime)')
                : (language === 'en' ? 'Waiting for live updates…' : 'Povezivanje na prijenos uživo…')}
            </p>
          )}
          </div>
        </section>

        <MatchHighlightsSection
          streamUrl={match.youtubeUrl ?? match.liveStreamUrl}
          highlights={match.highlights}
          language={language}
        />
        <MatchLineupSection match={match} language={language} />
        <MatchStatisticsSection match={match} stats={stats} language={language} />
        <MatchEventsAndCommentarySection
          events={match.events ?? []}
          comments={match.liveComments ?? []}
          language={language}
        />
        <MatchRelatedNewsSection items={relatedNews} language={language} />
      </div>
    </div>
  );
}
