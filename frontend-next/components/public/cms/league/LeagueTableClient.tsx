'use client';
import { useRef, useState } from 'react';
import { editionLabel, type SeasonEdition } from '@/lib/season-utils';
import { LeagueStandingsMobile } from './LeagueStandingsMobile';
import { LeagueStandingsTable } from './LeagueStandingsTable';
import type { StandingRow } from './shared';

export function LeagueTableClient({ editions, initialEditionId, initialRows, ownClubId, fallbackTitle, subtitle, empty }: { editions: SeasonEdition[]; initialEditionId?: string; initialRows: StandingRow[]; ownClubId?: string; fallbackTitle: string; subtitle: string; empty: string }) {
  const [editionId, setEditionId] = useState(initialEditionId);
  const [rows, setRows] = useState(initialRows);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);
  const requestNumber = useRef(0);
  const selected = editions.find(e => e.id === editionId);
  async function select(id: string) {
    const currentRequest = ++requestNumber.current;
    setEditionId(id); setLoading(true); setError(false);
    try {
      const response = await fetch(`/api/backend/statistics/standings?seasonId=${encodeURIComponent(id)}`);
      if (!response.ok) throw new Error(`standings ${response.status}`);
      const value: unknown = await response.json();
      if (!Array.isArray(value)) throw new Error('invalid standings');
      if (currentRequest === requestNumber.current) setRows(value as StandingRow[]);
    } catch { if (currentRequest === requestNumber.current) setError(true); }
    finally { if (currentRequest === requestNumber.current) setLoading(false); }
  }
  return <section id="liga" className="widget-section"><div className="widget-section-bg"/><div className="relative mx-auto max-w-6xl px-4 sm:px-6">
    <div className="mb-10 md:mb-14"><div className="mb-4 flex items-center gap-4"><div className="h-px flex-1 bg-gradient-to-r from-transparent via-primary-light/30 to-transparent"/><span className="text-xs font-bold uppercase tracking-[0.3em] text-primary-light">FK Gračanica</span><div className="h-px flex-1 bg-gradient-to-r from-transparent via-primary-light/30 to-transparent"/></div><h2 className="font-display text-center text-3xl font-bold uppercase tracking-wider text-gradient-club sm:text-4xl md:text-5xl">{selected ? editionLabel(selected) : fallbackTitle}</h2><p className="mx-auto mt-4 max-w-2xl text-center text-base leading-relaxed text-text-muted md:text-lg">{subtitle}</p></div>
    {editions.length > 1 && <div className="mb-4 flex flex-wrap gap-2">{editions.map(e => <button key={e.id} type="button" onClick={() => void select(e.id)} className={`rounded-full px-4 py-2 text-xs font-semibold uppercase tracking-wider transition ${e.id === editionId ? 'bg-primary text-white shadow-[0_0_20px_rgba(0,102,255,0.35)]' : 'glass-premium text-white/80 hover:text-white'}`}>{editionLabel(e)}{e.competition?.isLeague ? ' · liga' : ''}</button>)}</div>}
    {loading ? <div className="h-48 w-full animate-pulse rounded-3xl bg-white/10"/> : error ? <p role="alert" className="p-6 text-center text-text-muted">Tabela trenutno nije dostupna.</p> : <div className="border-gradient-club glass-premium overflow-hidden rounded-3xl"><LeagueStandingsMobile rows={rows}/><div className="hidden overflow-x-auto overflow-y-hidden overscroll-x-contain lg:block [scrollbar-width:thin] [scrollbar-color:rgba(255,255,255,0.15)_transparent] [&::-webkit-scrollbar]:h-1.5 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-white/15 [&::-webkit-scrollbar-track]:bg-transparent"><LeagueStandingsTable rows={rows} highlightClubId={ownClubId}/></div>{rows.length === 0 && <p className="p-6 text-center text-text-muted">{empty}</p>}</div>}
  </div></section>;
}
