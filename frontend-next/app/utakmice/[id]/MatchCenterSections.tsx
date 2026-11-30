'use client';

import Link from 'next/link';
import {
  liveEventLabel,
  liveEventPeople,
  type LiveMatchComment,
  type LiveMatchData,
  type LiveMatchEvent,
  type LiveMatchHighlight,
  type LiveMatchLineup,
} from '../../../lib/live-match';
import {
  hasTeamMatchStats,
  highlightEmbedUrl,
  splitMatchLineup,
  type MatchStatisticsOverview,
  type PlayerMatchStat,
  type RelatedMatchNewsItem,
} from '../../../lib/match-center';
import type { PublicLanguage } from '../../../lib/public-language';

function SectionHeading({ children }: { children: string }) {
  return (
    <h2 className="font-display text-lg font-bold tracking-tight text-text sm:text-xl">
      {children}
    </h2>
  );
}

export function MatchHighlightsSection({
  streamUrl,
  highlights,
  language,
}: {
  streamUrl?: string | null;
  highlights?: LiveMatchHighlight[] | null;
  language: PublicLanguage;
}) {
  const safeStream = highlightEmbedUrl(streamUrl);
  const safeClips = (highlights ?? [])
    .map((clip) => ({ ...clip, embedUrl: highlightEmbedUrl(clip.youtubeUrl, clip.startSeconds) }))
    .filter((clip): clip is LiveMatchHighlight & { embedUrl: string } => Boolean(clip.embedUrl));

  if (!safeStream && safeClips.length === 0) return null;

  return (
    <section className="mt-10 space-y-8">
      {safeStream && (
        <div>
          <SectionHeading>{language === 'en' ? 'Match stream' : 'Prijenos utakmice'}</SectionHeading>
          <div className="mt-3 aspect-video overflow-hidden rounded-2xl border border-border bg-black">
            <iframe
              title={language === 'en' ? 'Match stream' : 'Prijenos utakmice'}
              src={safeStream}
              className="h-full w-full"
              sandbox="allow-scripts allow-same-origin allow-presentation"
              allow="encrypted-media; picture-in-picture"
              allowFullScreen
              referrerPolicy="strict-origin-when-cross-origin"
            />
          </div>
        </div>
      )}
      {safeClips.length > 0 && (
        <div>
          <SectionHeading>{language === 'en' ? 'Highlights' : 'Sažeci i ključni trenuci'}</SectionHeading>
          <ul className="mt-3 grid gap-6">
            {safeClips.map((clip) => (
              <li key={clip.id}>
                <p className="mb-2 text-sm font-semibold text-text">{clip.title}</p>
                <div className="aspect-video overflow-hidden rounded-2xl border border-border bg-black">
                  <iframe
                    title={clip.title}
                    src={clip.embedUrl}
                    className="h-full w-full"
                    sandbox="allow-scripts allow-same-origin allow-presentation"
                    allow="encrypted-media; picture-in-picture"
                    allowFullScreen
                    referrerPolicy="strict-origin-when-cross-origin"
                  />
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}

function LineupGroup({ title, rows }: { title: string; rows: LiveMatchLineup[] }) {
  if (!rows.length) return null;
  return (
    <div>
      <h3 className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-text-muted">{title}</h3>
      <ul className="space-y-1.5 text-sm">
        {rows.map((row) => {
          const fullName = [row.player?.firstName, row.player?.lastName].filter(Boolean).join(' ');
          const playerId = row.player?.id ?? row.playerId;
          return (
            <li key={row.id} className="flex items-center gap-2 text-text">
              {row.player?.number != null && (
                <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-primary/10 font-mono text-xs font-bold text-primary-light">
                  {row.player.number}
                </span>
              )}
              {playerId && fullName ? (
                <Link href={`/igrac/${encodeURIComponent(playerId)}`} className="truncate hover:text-primary-light hover:underline">
                  {fullName}
                </Link>
              ) : (
                <span className="truncate">{fullName || '—'}</span>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export function MatchLineupSection({ match, language }: { match: LiveMatchData; language: PublicLanguage }) {
  const split = splitMatchLineup(match);
  if (split.total === 0) return null;

  const startersLabel = language === 'en' ? 'Starting XI' : 'Startna postava';
  const subsLabel = language === 'en' ? 'Substitutes' : 'Rezerve';

  return (
    <section className="mt-10">
      <SectionHeading>{language === 'en' ? 'Lineups' : 'Postave'}</SectionHeading>
      <div className="mt-3 grid gap-4 md:grid-cols-2">
        {[
          { name: match.homeClub?.name ?? (language === 'en' ? 'Home' : 'Domaći'), group: split.home },
          { name: match.awayClub?.name ?? (language === 'en' ? 'Away' : 'Gosti'), group: split.away },
        ].map((side) =>
          side.group.starters.length || side.group.subs.length ? (
            <div key={side.name} className="rounded-2xl border border-border bg-surface p-5">
              <p className="mb-4 font-display text-sm font-bold uppercase tracking-wider text-text">{side.name}</p>
              <div className="space-y-4">
                <LineupGroup title={startersLabel} rows={side.group.starters} />
                <LineupGroup title={subsLabel} rows={side.group.subs} />
              </div>
            </div>
          ) : null,
        )}
      </div>
    </section>
  );
}

function StatBar({ label, home, away, suffix = '' }: { label: string; home: number; away: number; suffix?: string }) {
  const total = home + away;
  const homePct = total > 0 ? Math.round((home / total) * 100) : 50;
  return (
    <div className="space-y-1.5">
      <div className="grid grid-cols-3 text-xs sm:text-sm">
        <span className="font-mono font-semibold tabular-nums text-text">{home}{suffix}</span>
        <span className="text-center text-text-muted">{label}</span>
        <span className="text-right font-mono font-semibold tabular-nums text-text">{away}{suffix}</span>
      </div>
      <div className="flex h-2 overflow-hidden rounded-full bg-surface-deep">
        <div className="bg-primary transition-all" style={{ width: `${homePct}%` }} />
        <div className="bg-text-muted/35 transition-all" style={{ width: `${100 - homePct}%` }} />
      </div>
    </div>
  );
}

function PlayerStatsTable({ title, players, language }: { title: string; players: PlayerMatchStat[]; language: PublicLanguage }) {
  if (!players.length) return null;
  const hasDetail = players.some((p) => p.goals || p.ownGoals || p.assists || p.yellowCards || p.redCards || p.shots || p.shotsOn);
  return (
    <div className="overflow-hidden rounded-2xl border border-border bg-surface">
      <p className="border-b border-border px-4 py-3 font-display text-sm font-bold uppercase tracking-wider text-text">{title}</p>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border bg-surface-deep text-left text-[10px] font-semibold uppercase tracking-wider text-text-muted">
              <th className="p-3">{language === 'en' ? 'Player' : 'Igrač'}</th>
              {hasDetail && (
                <>
                  <th className="p-3 text-center">G</th>
                  <th className="p-3 text-center">AG</th>
                  <th className="p-3 text-center">A</th>
                  <th className="p-3 text-center">U</th>
                  <th className="p-3 text-center">U+</th>
                  <th className="p-3 text-center">{language === 'en' ? 'Y/R' : 'Ž/C'}</th>
                </>
              )}
            </tr>
          </thead>
          <tbody>
            {players.map((p) => (
              <tr key={p.playerId} className="border-b border-border/60 last:border-0">
                <td className="p-3">
                  <Link href={`/igrac/${encodeURIComponent(p.playerId)}`} className="font-medium text-text hover:text-primary-light hover:underline">
                    {p.firstName} {p.lastName}
                  </Link>
                  {!p.isStarter && <span className="ml-2 text-xs text-text-muted">({language === 'en' ? 'sub' : 'rez'})</span>}
                </td>
                {hasDetail && (
                  <>
                    <td className="p-3 text-center font-mono tabular-nums">{p.goals || '—'}</td>
                    <td className="p-3 text-center font-mono tabular-nums">{p.ownGoals || '—'}</td>
                    <td className="p-3 text-center font-mono tabular-nums">{p.assists || '—'}</td>
                    <td className="p-3 text-center font-mono tabular-nums">{p.shots || '—'}</td>
                    <td className="p-3 text-center font-mono tabular-nums">{p.shotsOn || '—'}</td>
                    <td className="p-3 text-center font-mono tabular-nums">
                      {p.yellowCards || p.redCards ? `${p.yellowCards}/${p.redCards}` : '—'}
                    </td>
                  </>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function MatchStatisticsSection({
  match,
  stats,
  language,
}: {
  match: LiveMatchData;
  stats: MatchStatisticsOverview | null;
  language: PublicLanguage;
}) {
  const played = match.status === 'FINISHED' || match.status === 'LIVE' || match.status === 'HALFTIME';
  if (!played || !stats) return null;
  const { home, away } = stats.team;
  const showTeam = hasTeamMatchStats(home, away);
  const showPlayers = stats.players.home.length > 0 || stats.players.away.length > 0;
  if (!showTeam && !showPlayers) return null;

  const homeName = match.homeClub?.name ?? (language === 'en' ? 'Home' : 'Domaći');
  const awayName = match.awayClub?.name ?? (language === 'en' ? 'Away' : 'Gosti');

  return (
    <section className="mt-10">
      <SectionHeading>{language === 'en' ? 'Match statistics' : 'Statistika utakmice'}</SectionHeading>
      {showTeam && (
        <div className="mt-3 space-y-4 rounded-2xl border border-border bg-surface p-5">
          <div className="grid grid-cols-3 text-xs font-semibold uppercase tracking-wider text-text-muted">
            <span>{homeName}</span>
            <span />
            <span className="text-right">{awayName}</span>
          </div>
          <StatBar label={language === 'en' ? 'Goals' : 'Golovi'} home={home.goals} away={away.goals} />
          {(home.possession != null || away.possession != null) && (
            <StatBar
              label={language === 'en' ? 'Possession' : 'Posjed'}
              home={home.possession ?? 100 - (away.possession ?? 50)}
              away={away.possession ?? 100 - (home.possession ?? 50)}
              suffix="%"
            />
          )}
          <StatBar label={language === 'en' ? 'Shots' : 'Udarci'} home={home.shots} away={away.shots} />
          <StatBar label={language === 'en' ? 'On target' : 'U okvir'} home={home.shotsOn} away={away.shotsOn} />
          <StatBar label={language === 'en' ? 'Corners' : 'Korneri'} home={home.corners} away={away.corners} />
          <StatBar label={language === 'en' ? 'Fouls' : 'Prekršaji'} home={home.fouls} away={away.fouls} />
          <StatBar label={language === 'en' ? 'Offsides' : 'Zaleđe'} home={home.offsides} away={away.offsides} />
          <StatBar label={language === 'en' ? 'Yellow cards' : 'Žuti kartoni'} home={home.yellowCards} away={away.yellowCards} />
          <StatBar label={language === 'en' ? 'Red cards' : 'Crveni kartoni'} home={home.redCards} away={away.redCards} />
          {(home.saves > 0 || away.saves > 0) && (
            <StatBar label={language === 'en' ? 'Saves' : 'Odbrane'} home={home.saves} away={away.saves} />
          )}
          {(home.penaltiesScored > 0 || away.penaltiesScored > 0 || home.penaltiesMissed > 0 || away.penaltiesMissed > 0) && (
            <>
              <StatBar label={language === 'en' ? 'Penalties scored' : 'Penali (gol)'} home={home.penaltiesScored} away={away.penaltiesScored} />
              <StatBar label={language === 'en' ? 'Penalties missed' : 'Penali (promašaj)'} home={home.penaltiesMissed} away={away.penaltiesMissed} />
            </>
          )}
        </div>
      )}
      {showPlayers && (
        <div className="mt-4 grid gap-4 lg:grid-cols-2">
          <PlayerStatsTable title={homeName} players={stats.players.home} language={language} />
          <PlayerStatsTable title={awayName} players={stats.players.away} language={language} />
        </div>
      )}
    </section>
  );
}

export function MatchEventsAndCommentarySection({
  events,
  comments,
  language,
}: {
  events: LiveMatchEvent[];
  comments: LiveMatchComment[];
  language: PublicLanguage;
}) {
  if (!events.length && !comments.length) return null;
  return (
    <div className="mt-10 grid gap-8 lg:grid-cols-2">
      {events.length > 0 && (
        <section>
          <SectionHeading>{language === 'en' ? 'Match events' : 'Događaji'}</SectionHeading>
          <ul className="mt-3 space-y-2">
            {events.map((ev) => {
              const people = liveEventPeople(ev);
              const playerId = ev.player?.id ?? ev.playerId;
              return (
                <li key={ev.id} className="flex items-start gap-3 rounded-xl border border-border bg-surface px-4 py-3 text-sm">
                  <span className="shrink-0 font-mono text-sm font-bold tabular-nums text-primary-light">{ev.minute}&apos;</span>
                  <div className="min-w-0">
                    <p className="font-semibold text-text">{liveEventLabel(ev.type, language)}</p>
                    {people && (
                      <p className="mt-0.5 text-text-muted">
                        {playerId ? (
                          <Link href={`/igrac/${encodeURIComponent(playerId)}`} className="hover:text-primary-light hover:underline">
                            {people}
                          </Link>
                        ) : people}
                      </p>
                    )}
                    {ev.description && <p className="mt-1 text-xs text-text-muted">{ev.description}</p>}
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      )}
      {comments.length > 0 && (
        <section>
          <SectionHeading>{language === 'en' ? 'Live commentary' : 'Komentari uživo'}</SectionHeading>
          <ul className="mt-3 space-y-2">
            {[...comments].reverse().map((comment) => (
              <li key={comment.id} className="flex items-start gap-3 rounded-xl border border-border bg-surface px-4 py-3 text-sm">
                {comment.minute != null && (
                  <span className="shrink-0 font-mono text-xs font-bold tabular-nums text-primary-light">{comment.minute}&apos;</span>
                )}
                <p className="min-w-0 text-text">{comment.message}</p>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

export function MatchRelatedNewsSection({
  items,
  language,
}: {
  items: RelatedMatchNewsItem[];
  language: PublicLanguage;
}) {
  if (!items.length) return null;
  return (
    <section className="mt-10">
      <SectionHeading>{language === 'en' ? 'Related news' : 'Povezane vijesti'}</SectionHeading>
      <div className="mt-3 space-y-2">
        {items.map((item) => (
          <Link
            key={item.id}
            href={`/vijesti/${encodeURIComponent(item.slug)}`}
            className="block rounded-xl border border-border bg-surface px-4 py-3 text-sm font-medium text-text transition hover:border-primary/40 hover:text-primary-light"
          >
            {item.title}
          </Link>
        ))}
      </div>
    </section>
  );
}
