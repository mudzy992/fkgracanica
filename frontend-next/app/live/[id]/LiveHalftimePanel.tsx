'use client';

import { useEffect, useState } from 'react';
import type { LiveMatchData } from '../../../lib/live-match';
import { mediaUrl } from '../../../lib/media';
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

function safeSponsorUrl(value?: string | null) {
  if (!value) return null;
  try {
    const url = new URL(value);
    return ['https:', 'http:'].includes(url.protocol) && !url.username && !url.password ? url.href : null;
  } catch { return null; }
}

export function LiveHalftimePanel({ match }: { match: LiveMatchData }) {
  const { language } = usePublicLanguage();
  const [overview, setOverview] = useState<MatchOverview | null>(null);
  const [sponsors, setSponsors] = useState<Sponsor[]>([]);
  const [audioUrl, setAudioUrl] = useState('');
  const [loading, setLoading] = useState(true);
  const finalPhase = match.liveBreak === 'POST_REGULATION' || match.liveBreak === 'POST_EXTRA';
  const showStats = !match.liveBreak || match.liveBreak === 'REGULAR_HT' || match.liveBreak === 'ET_HT' || match.liveBreak === 'NONE';
  const heading = language === 'en'
    ? (match.liveBreak === 'ET_HT' ? 'Extra-time break' : finalPhase ? 'Break before the decision' : 'Half-time')
    : (match.liveBreak === 'ET_HT' ? 'Pauza produžetaka' : finalPhase ? 'Pauza prije odluke' : 'Poluvrijeme');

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
  const hasStats = ROWS.some(([key]) => (home[key] ?? 0) + (away[key] ?? 0) > 0);
  return (
    <section aria-labelledby="halftime-title" className="border-t border-white/10 bg-gradient-to-b from-slate-950 to-black px-4 py-8 sm:px-8 sm:py-10">
      <div className="mx-auto max-w-3xl">
        <div className="text-center">
          <span className="rounded-full bg-amber-400 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.2em] text-black">{heading}</span>
          <h2 id="halftime-title" className="sr-only">{heading} — {language === 'en' ? 'statistics and sponsors' : 'statistika i partneri'}</h2>
          <p className="mt-3 font-display text-3xl font-bold tabular-nums">{match.homeScore ?? 0} <span className="text-white/75">:</span> {match.awayScore ?? 0}</p>
          <p className="mt-1 text-sm text-white/75">{match.homeClub?.name ?? (language === 'en' ? 'Home' : 'Domaćin')} — {match.awayClub?.name ?? (language === 'en' ? 'Away' : 'Gost')}</p>
        </div>

        <LivePrematchAudio url={audioUrl} />
        {showStats ? <div className="mt-8">
          <h3 className="mb-4 text-center text-xs font-semibold uppercase tracking-[0.22em] text-white/75">{language === 'en' ? 'Match statistics' : 'Statistika utakmice'}</h3>
          {loading ? <div className="h-48 animate-pulse rounded-2xl bg-white/5" aria-label={language === 'en' ? 'Loading statistics' : 'Učitavanje statistike'} /> : hasStats ? (
            <div className="overflow-hidden rounded-2xl border border-white/10 bg-white/5">
              <div className="grid grid-cols-[1fr_auto_1fr] gap-3 border-b border-white/10 px-4 py-3 text-xs text-white/75">
                <span className="truncate text-right">{match.homeClub?.name ?? (language === 'en' ? 'Home' : 'Domaći')}</span><span>{language === 'en' ? 'Statistics' : 'Statistika'}</span><span className="truncate">{match.awayClub?.name ?? (language === 'en' ? 'Away' : 'Gosti')}</span>
              </div>
              <dl className="divide-y divide-white/5">
                {ROWS.filter(([key]) => key !== 'redCards' || home.redCards + away.redCards > 0).map(([key, bsLabel, enLabel]) => (
                  <div key={key} className="grid grid-cols-[1fr_auto_1fr] items-center gap-3 px-4 py-2.5 text-sm">
                    <dd className="text-right font-semibold tabular-nums">{home[key] ?? 0}</dd><dt className="text-center text-xs text-white/75">{language === 'en' ? enLabel : bsLabel}</dt><dd className="font-semibold tabular-nums">{away[key] ?? 0}</dd>
                  </div>
                ))}
              </dl>
            </div>
          ) : <p className="rounded-2xl border border-dashed border-white/15 px-4 py-8 text-center text-sm text-white/75">{language === 'en' ? 'Statistics are temporarily unavailable.' : 'Statistika trenutno nije dostupna.'}</p>}
        </div> : finalPhase ? <p className="mt-8 rounded-2xl border border-amber-300/20 bg-amber-300/5 px-4 py-6 text-center text-sm text-amber-100">{language === 'en'
            ? (match.liveBreak === 'POST_REGULATION' ? 'The score is level after regulation. Extra time follows.' : `Extra time ended level. Penalties follow${match.penaltyHomeScore != null ? ` (${match.penaltyHomeScore}:${match.penaltyAwayScore ?? 0})` : ''}.`)
            : (match.liveBreak === 'POST_REGULATION' ? 'Rezultat je neriješen nakon regularnog dijela. Slijede produžeci.' : `Produžeci su završeni neriješeno. Slijede penali${match.penaltyHomeScore != null ? ` (${match.penaltyHomeScore}:${match.penaltyAwayScore ?? 0})` : ''}.`)}</p> : null}

        <div className="mt-8">
          <h3 className="mb-4 text-center text-xs font-semibold uppercase tracking-[0.22em] text-amber-200/70">{language === 'en' ? 'Our partners' : 'Naši partneri'}</h3>
          {loading ? <div className="h-16 animate-pulse rounded-2xl bg-white/5" /> : sponsors.length ? (
            <ul className="flex flex-wrap items-center justify-center gap-3">
              {sponsors.map((sponsor) => {
                const logo = mediaUrl(sponsor.logoPath, 'medium');
                const href = safeSponsorUrl(sponsor.url);
                return <li key={sponsor.id} className="rounded-xl border border-white/10 bg-white/5 px-4 py-3">
                  {href ? <a href={href} target="_blank" rel="noopener noreferrer" aria-label={sponsor.name} className="flex min-h-8 items-center justify-center">{logo ? <img src={logo} alt={sponsor.name} className="max-h-10 max-w-36 object-contain" /> : sponsor.name}</a> : <span className="flex min-h-8 items-center justify-center">{logo ? <img src={logo} alt={sponsor.name} className="max-h-10 max-w-36 object-contain" /> : sponsor.name}</span>}
                </li>;
              })}
            </ul>
          ) : <p className="text-center text-sm text-white/75">{language === 'en' ? 'Thank you to our partners.' : 'Hvala našim partnerima.'}</p>}
        </div>
      </div>
    </section>
  );
}
