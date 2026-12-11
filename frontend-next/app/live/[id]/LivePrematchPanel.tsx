'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { canShowMatchTicketCta, resolvePrematchLineup, type LiveMatchData, type LiveMatchLineup, type LiveSquadSlot } from '../../../lib/live-match';
import { mediaUrl } from '../../../lib/media';
import { LivePrematchAudio } from './LivePrematchAudio';
import { usePublicLanguage } from '../../../components/public/PublicLanguageProvider';
import { localizeCmsValue } from '../../../lib/cms-localization';
import { prematchCountdown } from '../../../lib/prematch-countdown';

type Sponsor = { id: string; name: string; logoPath?: string | null; url?: string | null };
type PublicSettings = Record<string, string>;
type TicketingPublicConfig = { modulesTicketing?: boolean; salesModes?: { boxOffice?: boolean; online?: boolean } };
const EMPTY_LINEUP: LiveMatchLineup[] = [];

function safeSponsorUrl(value?: string | null) {
  if (!value) return null;
  try {
    const url = new URL(value);
    return ['https:', 'http:'].includes(url.protocol) && !url.username && !url.password ? url.href : null;
  } catch { return null; }
}

function playerName(player?: LiveMatchLineup['player'] | null, language: 'bs' | 'en' = 'bs') {
  return [player?.firstName, player?.lastName].filter(Boolean).join(' ') || (language === 'en' ? 'Player' : 'Igrač');
}

function pitchCoordinates(row: LiveMatchLineup) {
  const x = row.positionX;
  const y = row.positionY;
  if (x == null || y == null || !Number.isFinite(x) || !Number.isFinite(y) || x < 0 || x > 100 || y < 0 || y > 100) return null;
  const squadLayout = row.id.startsWith('squad-') && !row.id.startsWith('squad-default-');
  return squadLayout ? { left: x, top: y } : { left: 100 - y, top: x };
}

function TeamLineup({ name, rows, crest }: { name: string; rows: LiveMatchLineup[]; crest?: string | null }) {
  const starters = rows.filter((row) => row.isStarter && row.player);
  const defaults = [{ left: 10, top: 50 }, { left: 30, top: 20 }, { left: 28, top: 40 }, { left: 28, top: 60 }, { left: 30, top: 80 }, { left: 50, top: 30 }, { left: 52, top: 50 }, { left: 50, top: 70 }, { left: 72, top: 25 }, { left: 78, top: 50 }, { left: 72, top: 75 }];
  const onPitch = starters.slice(0, 11).map((row, index) => ({ row, point: pitchCoordinates(row) ?? defaults[index] }));
  const extras = starters.slice(11);
  if (!onPitch.length) return null;
  const pitch = (horizontal: boolean) => <div className={`relative overflow-hidden rounded-2xl border border-primary/20 bg-gradient-to-b from-emerald-900/95 via-emerald-800/85 to-emerald-950 shadow-[0_0_48px_rgba(0,102,255,0.12)] ${horizontal ? 'aspect-[16/9] w-full' : 'aspect-[3/4] w-full mx-auto max-w-lg'}`}>
    <div className="absolute inset-3 rounded-lg border-2 border-white/30 md:inset-4" /><div className={`absolute bg-white/30 ${horizontal ? 'left-1/2 top-3 bottom-3 w-0.5 -translate-x-1/2 md:top-4 md:bottom-4' : 'left-3 right-3 top-1/2 h-0.5 -translate-y-1/2 md:left-4 md:right-4'}`} /><div className={`absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white/30 ${horizontal ? 'h-20 w-20 md:h-28 md:w-28' : 'h-24 w-24'}`} />
    {onPitch.map(({ row, point }) => <div key={row.id} className="absolute z-10 -translate-x-1/2 -translate-y-1/2" style={{ left: `${horizontal ? point.left : point.top}%`, top: `${horizontal ? point.top : 100 - point.left}%` }}><div className="flex flex-col items-center gap-0.5" aria-label={playerName(row.player)}>{row.player?.photoPath ? <img loading="lazy" decoding="async" src={mediaUrl(row.player.photoPath, 'thumb')} alt="" className="h-7 w-7 rounded-full border-2 border-white object-cover md:h-8 md:w-8" /> : crest ? <img loading="lazy" decoding="async" src={mediaUrl(crest, 'thumb')} alt="" className="h-7 w-7 rounded-full border-2 border-white bg-white/95 object-contain p-0.5 md:h-8 md:w-8" /> : <div className="flex h-7 w-7 items-center justify-center rounded-full bg-primary text-[8px] font-bold text-white md:h-8 md:w-8 md:text-[9px]">{row.player?.number ?? '?'}</div>}<span className="max-w-[3.75rem] truncate text-center text-[8px] font-medium leading-tight text-white md:max-w-[4.25rem] md:text-[9px]">{row.player?.firstName?.[0]}. {row.player?.lastName}</span></div></div>)}
  </div>;
  return <div className="border-gradient-club glass-premium overflow-hidden rounded-3xl p-4 sm:p-6 md:p-7"><h2 className="mb-4 text-center text-[10px] font-semibold uppercase tracking-[0.25em] text-white/75 sm:text-[11px]">Postava — {name}</h2><div className="hidden lg:block">{pitch(true)}</div><div className="lg:hidden">{pitch(false)}</div>{extras.length > 0 && <p className="mt-3 text-center text-xs text-white/75">Ostali spremljeni starteri: {extras.map((row) => playerName(row.player)).join(', ')}</p>}</div>;
}

export function LivePrematchPanel({ match }: { match: LiveMatchData }) {
  const { language } = usePublicLanguage();
  const copy = language === 'en'
    ? { home: 'Home', away: 'Away', liveSoon: 'Live coverage starts soon', kickoff: 'Kick-off', unavailableTime: 'Schedule unavailable', lineups: 'Announced lineups', show: 'Show', partners: 'Our partners', noSponsors: 'No sponsors are available.', buyTickets: 'Buy tickets', matchDetails: 'Match details', league: 'League' }
    : { home: 'domaćina', away: 'gosta', liveSoon: 'Uskoro uživo', kickoff: 'Početak utakmice', unavailableTime: 'Termin nije dostupan', lineups: 'Najavljene postave', show: 'Prikaži', partners: 'Naši partneri', noSponsors: 'Nema sponzora.', buyTickets: 'Kupi ulaznice', matchDetails: 'Detalji utakmice', league: 'Liga' };
  const [now, setNow] = useState(0);
  const [homeSquad, setHomeSquad] = useState<LiveSquadSlot[]>([]);
  const [awaySquad, setAwaySquad] = useState<LiveSquadSlot[]>([]);
  const [sponsors, setSponsors] = useState<Sponsor[]>([]);
  const [settings, setSettings] = useState<PublicSettings>({});
  const [ticketing, setTicketing] = useState<TicketingPublicConfig | null>(null);
  const [showAway, setShowAway] = useState(false);
  const [loading, setLoading] = useState(true);
  const kickoff = new Date(match.scheduledAt).getTime();
  const savedLineups = match.lineup ?? match.lineups ?? EMPTY_LINEUP;

  useEffect(() => {
    setNow(Date.now());
    const interval = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(interval);
  }, []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    const loadSquad = async (clubId?: string) => {
      if (!clubId) return [] as LiveSquadSlot[];
      try {
        const response = await fetch(`/api/backend/clubs/${encodeURIComponent(clubId)}/squad`, { cache: 'no-store' });
        if (!response.ok) return [];
        const data = await response.json() as { slots?: unknown } | unknown[];
        if (Array.isArray(data)) return localizeCmsValue(data, language) as LiveSquadSlot[];
        const slots = (data as { slots?: unknown } | null)?.slots;
        return Array.isArray(slots) ? localizeCmsValue(slots, language) as LiveSquadSlot[] : [];
      } catch { return []; }
    };
    const loadPublicJson = async <T,>(path: string, fallback: T): Promise<T> => {
      try {
        const response = await fetch(`/api/backend${path}`, { cache: 'no-store' });
        return response.ok ? await response.json() as T : fallback;
      } catch { return fallback; }
    };
    Promise.all([
      loadSquad(match.homeClubId),
      loadSquad(match.awayClubId),
      loadPublicJson<Sponsor[]>('/sponsors', []),
      loadPublicJson<PublicSettings>('/settings/public', {}),
      loadPublicJson<TicketingPublicConfig | null>('/ticketing/config', null),
    ]).then(([home, away, sponsorRows, publicSettings, ticketingConfig]) => {
      if (!active) return;
      setHomeSquad(home);
      setAwaySquad(away);
      setSponsors(Array.isArray(sponsorRows) ? localizeCmsValue(sponsorRows, language) as Sponsor[] : []);
      setSettings(publicSettings ?? {});
      setTicketing(ticketingConfig);
      setLoading(false);
    }).catch(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [language, match.awayClubId, match.homeClubId, match.lineupConfigured, match.id, savedLineups]);

  const lineup = useMemo(() => resolvePrematchLineup(match, homeSquad, awaySquad), [awaySquad, homeSquad, match]);
  const homeRows = lineup.filter((row) => row.clubId === match.homeClubId);
  const awayRows = lineup.filter((row) => row.clubId === match.awayClubId);
  const showTicketCta = canShowMatchTicketCta({
    status: match.status,
    ownHomeClub: match.homeClub?.isOwnClub,
    moduleSetting: settings['modules.ticketing'],
    modulesTicketing: ticketing?.modulesTicketing,
    boxOffice: ticketing?.salesModes?.boxOffice,
    online: ticketing?.salesModes?.online,
  });
  const displayAway = awayRows.some((row) => row.isStarter) && (!homeRows.some((row) => row.isStarter) || showAway);

  useEffect(() => {
    if (!homeRows.some((row) => row.isStarter) || !awayRows.some((row) => row.isStarter)) return;
    const timer = window.setInterval(() => setShowAway((value) => !value), 12_000);
    return () => window.clearInterval(timer);
  }, [homeRows.length, awayRows.length]);

  const remaining = now ? prematchCountdown(kickoff - now) : null;
  const crest = (club: LiveMatchData['homeClub']) => {
    const path = club?.crestPath ?? club?.logoPath;
    return path ? <img loading="lazy" decoding="async" src={mediaUrl(path, 'medium')} alt={club?.name ?? ''} className="h-16 w-16 object-contain" /> : <div aria-hidden="true" className="flex h-16 w-16 items-center justify-center rounded-full bg-primary/10 text-xs font-bold text-primary">{club?.name?.slice(0, 2).toUpperCase() ?? 'FK'}</div>;
  };
  return (
    <div className="relative flex min-h-dvh flex-col overflow-y-auto bg-gradient-to-b from-slate-950 via-slate-900 to-black px-4 py-6 text-white sm:px-8 sm:py-10">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(0,102,255,0.14),transparent_55%)]" />
      <LivePrematchAudio url={settings['live.prematchAudioUrl']} />
      <div className="relative mx-auto w-full max-w-3xl text-center">
        <h1 className="sr-only">{match.homeClub?.name} — {match.awayClub?.name}</h1>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/90 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.2em]"><span className="h-1.5 w-1.5 animate-pulse rounded-full bg-white" />Uskoro uživo</span>
        <div className="mt-8 overflow-hidden rounded-3xl border border-white/10 bg-white/5 px-4 py-8 backdrop-blur-sm sm:px-8 sm:py-10">
          <div className="flex items-center justify-center gap-4 sm:gap-8"><div className="flex min-w-0 flex-1 flex-col items-center gap-2">{crest(match.homeClub)}<span className="truncate text-sm font-semibold">{match.homeClub?.name}</span></div><div className="font-display text-2xl font-bold text-white/75 sm:text-3xl">vs</div><div className="flex min-w-0 flex-1 flex-col items-center gap-2">{crest(match.awayClub)}<span className="truncate text-sm font-semibold">{match.awayClub?.name}</span></div></div>
          {remaining?.started ? <p className="mt-8 text-sm font-medium text-amber-300">Utakmica uskoro počinje…</p> : <div className="mt-8 font-mono text-4xl font-bold tabular-nums tracking-tight text-amber-300 sm:text-5xl" aria-live="off">{remaining?.text ?? '--:--:--'}</div>}
        </div>
      </div>

      {(displayAway ? awayRows : homeRows).some((row) => row.isStarter && row.player) && <section className="relative mx-auto mt-8 w-full max-w-xl sm:max-w-2xl"><TeamLineup name={(displayAway ? match.awayClub?.name : match.homeClub?.name) ?? ''} rows={displayAway ? awayRows : homeRows} crest={displayAway ? (match.awayClub?.crestPath ?? match.awayClub?.logoPath) : (match.homeClub?.crestPath ?? match.homeClub?.logoPath)} /></section>}

      <section className="relative mx-auto mt-8 w-full max-w-3xl flex-1">
        <h2 className="mb-4 text-center text-[10px] font-semibold uppercase tracking-[0.25em] text-amber-300/80">Naši partneri</h2>
        {loading ? <div className="h-24 animate-pulse rounded-xl bg-white/5" /> : sponsors.length ? <div className="space-y-3"><SponsorMarquee sponsors={sponsors.slice(0, Math.ceil(sponsors.length / 2))} /><SponsorMarquee sponsors={sponsors.slice(Math.ceil(sponsors.length / 2))} reverse /></div> : <p className="text-center text-sm text-white/75">Nema sponzora.</p>}
      </section>

      <div className="relative mx-auto mt-8 flex flex-wrap justify-center gap-3">
        {showTicketCta && <LinkButton href={`/ulaznice?matchId=${encodeURIComponent(match.id)}`} primary>{copy.buyTickets}</LinkButton>}
        <LinkButton href={`/utakmice/${encodeURIComponent(match.id)}`}>{copy.matchDetails}</LinkButton>
        <LinkButton href="/liga">{copy.league}</LinkButton>
      </div>
    </div>
  );
}

function SponsorMarquee({ sponsors, reverse = false }: { sponsors: Sponsor[]; reverse?: boolean }) {
  if (!sponsors.length) return null;
  return <div className="sponsors-marquee-mask relative overflow-hidden py-2"><div className={`sponsors-marquee-track flex w-max gap-6 ${reverse ? 'sponsors-marquee-reverse' : ''}`}>{[...sponsors, ...sponsors].map((sponsor, index) => {
    const href = safeSponsorUrl(sponsor.url);
    const content = <div className="flex h-20 w-44 shrink-0 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-background px-6 shadow-sm transition hover:border-accent/30 hover:shadow-md">{sponsor.logoPath ? <img loading="lazy" decoding="async" src={mediaUrl(sponsor.logoPath, 'thumb')} alt={sponsor.name} className="max-h-12 max-w-full object-contain" /> : <span className="text-center text-sm font-semibold text-text-muted">{sponsor.name}</span>}</div>;
    return href ? <a key={`${sponsor.id}-${index}`} href={href} target="_blank" rel="noopener noreferrer" title={sponsor.name} className="shrink-0" aria-hidden={index >= sponsors.length ? true : undefined} tabIndex={index >= sponsors.length ? -1 : undefined}>{content}</a> : <div key={`${sponsor.id}-${index}`} aria-hidden={index >= sponsors.length ? true : undefined}>{content}</div>;
  })}</div></div>;
}

function LinkButton({ href, children, primary }: { href: string; children: ReactNode; primary?: boolean }) {
  return <Link href={href} className={`rounded-full px-5 py-2.5 text-sm transition ${primary ? 'bg-primary font-semibold text-white hover:bg-primary/90' : 'bg-white/10 text-white hover:bg-white/20'}`}>{children}</Link>;
}
