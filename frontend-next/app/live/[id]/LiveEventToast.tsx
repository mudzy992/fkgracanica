'use client';

import { useEffect, useState } from 'react';
import { liveEventLabel, liveEventPeople, type LiveMatchEvent } from '../../../lib/live-match';
import { usePublicLanguage } from '../../../components/public/PublicLanguageProvider';

const DURATIONS: Record<string, number> = {
  GOAL: 15_000, OWN_GOAL: 15_000, PENALTY_SCORED: 15_000,
  YELLOW_CARD: 8_000, RED_CARD: 10_000, PENALTY_MISSED: 8_000, SUBSTITUTION: 7_000,
};
const TOASTABLE = new Set(['GOAL', 'OWN_GOAL', 'YELLOW_CARD', 'RED_CARD', 'PENALTY_SCORED', 'PENALTY_MISSED', 'SUBSTITUTION']);

export function LiveEventToast({ events, className = '' }: { events?: LiveMatchEvent[] | null; className?: string }) {
  const { language } = usePublicLanguage();
  const [toast, setToast] = useState<LiveMatchEvent | null>(null);
  const latest = events?.at(-1);
  useEffect(() => {
    if (!latest) return;
    const whistle = ['KICKOFF', 'HALFTIME', 'SECOND_HALF'].includes(latest.type) && latest.description?.includes('Sudijska');
    if (!TOASTABLE.has(latest.type) && !whistle) return;
    setToast(latest);
    const timer = window.setTimeout(() => setToast(null), DURATIONS[latest.type] ?? 8_000);
    return () => window.clearTimeout(timer);
  }, [latest?.id, latest?.type, latest?.description]);
  if (!toast) return null;
  const people = liveEventPeople(toast);
  const style = toast.type === 'GOAL' || toast.type === 'PENALTY_SCORED' ? 'border-blue-400/50' : toast.type === 'OWN_GOAL' ? 'border-amber-400/60' : toast.type === 'RED_CARD' ? 'border-red-500/60' : toast.type === 'YELLOW_CARD' ? 'border-yellow-400/60' : 'border-white/20';
  return <div aria-live="assertive" className={`pointer-events-none rounded-2xl border ${style} bg-black/90 px-5 py-4 text-white shadow-2xl backdrop-blur-md ${className}`}>
    <p className="text-xs uppercase tracking-widest text-amber-300">{toast.minute}′</p>
    <p className="font-display text-xl font-bold">{liveEventLabel(toast.type, language)}</p>
    {people && <p className="mt-1 text-sm text-white/90">{people}</p>}
    {toast.description && !people && <p className="mt-1 text-sm text-white/80">{toast.description}</p>}
  </div>;
}
