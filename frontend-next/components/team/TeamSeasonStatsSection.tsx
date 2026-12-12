'use client';
import { useEffect, useMemo, useState } from 'react';
import { calendarKey, participationsInCalendar, pickDefaultParticipation, uniqueCalendarSeasons, type ClubParticipation } from '@/lib/club-participation';
import { TeamSeasonStats } from './TeamSeasonStats';
import type { ClubSeasonStats } from './types';

export function TeamSeasonStatsSection({ clubId, items, initialStats }: { clubId: string; items: ClubParticipation[]; initialStats: ClubSeasonStats | null }) {
  const years = useMemo(() => uniqueCalendarSeasons(items), [items]);
  const initial = pickDefaultParticipation(items);
  const [yearKey, setYearKey] = useState(() => initial ? calendarKey(initial) : years[0]?.key);
  const inYear = useMemo(() => (yearKey ? participationsInCalendar(items, yearKey) : []).slice().sort((a, b) => Number(b.isLeague) - Number(a.isLeague) || a.competitionName.localeCompare(b.competitionName)), [items, yearKey]);
  const [seasonId, setSeasonId] = useState(() => initial?.seasonId);
  const [stats, setStats] = useState(initialStats);
  const [loading, setLoading] = useState(Boolean(initial?.seasonId));
  useEffect(() => {
    const controller = new AbortController();
    if (!seasonId) return () => controller.abort();
    setLoading(true);
    fetch(`/api/backend/clubs/${encodeURIComponent(clubId)}/stats?seasonId=${encodeURIComponent(seasonId)}`, { signal: controller.signal })
      .then((response) => { if (!response.ok) throw new Error('Team statistics unavailable'); return response.json() as Promise<ClubSeasonStats>; })
      .then(setStats).catch(() => { if (!controller.signal.aborted) console.warn('Team statistics unavailable'); }).finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [clubId, seasonId]);
  function selectYear(key: string) {
    setYearKey(key);
    const next = participationsInCalendar(items, key);
    setSeasonId(pickDefaultParticipation(next)?.seasonId);
  }
  const pill = (active: boolean) => `rounded-full px-4 py-2 text-xs font-semibold uppercase tracking-wider transition ${active ? 'bg-primary text-white shadow-[0_0_20px_rgba(0,102,255,0.35)]' : 'glass-premium text-white/80 hover:text-white'}`;
  if (loading && !stats) return <div className="h-48 animate-pulse rounded-2xl bg-surface" />;
  return <div className="space-y-5">
    {years.length > 1 && <div className="flex flex-wrap gap-2">{years.map((year) => <button type="button" key={year.key} className={pill(year.key === yearKey)} onClick={() => selectYear(year.key)}>{year.label}</button>)}</div>}
    {inYear.length > 1 && <div className="flex flex-wrap gap-2">{inYear.map((p) => <button type="button" key={p.seasonId} className={pill(p.seasonId === seasonId)} onClick={() => setSeasonId(p.seasonId)}>{p.competitionName}{p.isLeague ? ' · liga' : ''}</button>)}</div>}
    <TeamSeasonStats stats={stats} />
  </div>;
}
