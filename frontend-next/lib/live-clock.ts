import type { LiveMatchData } from './live-match';

export interface LiveClockState {
  minute: number;
  second: number;
  stoppage: number;
  showStoppage: boolean;
  periodLabel: string;
  needsStoppageInput: boolean;
}

const PERIODS = {
  FIRST_HALF: { start: 0, end: 45, label: '1. poluvrijeme', key: 'stoppageFirstHalf' },
  SECOND_HALF: { start: 46, end: 90, label: '2. poluvrijeme', key: 'stoppageSecondHalf' },
  EXTRA_FIRST: { start: 91, end: 105, label: '1. produžetak', key: 'stoppageExtraFirst' },
  EXTRA_SECOND: { start: 106, end: 120, label: '2. produžetak', key: 'stoppageExtraSecond' },
} as const;

export function computeLiveClock(match: LiveMatchData, now = Date.now()): LiveClockState | null {
  const period = match.matchPeriod;
  if (match.status !== 'LIVE' || !match.clockStartedAt || !period || period === 'PENALTIES') return null;
  const config = PERIODS[period];
  if (!config) return null;
  const elapsed = Math.max(0, Math.floor((now - new Date(match.clockStartedAt).getTime()) / 1000));
  const inPeriodMinute = Math.floor(elapsed / 60);
  const minute = period === 'FIRST_HALF' ? inPeriodMinute : config.start + inPeriodMinute - 1;
  const stoppage = match[config.key] ?? 0;
  const duration = config.end - config.start + (period === 'FIRST_HALF' ? 0 : 1);
  return {
    minute,
    second: elapsed % 60,
    stoppage,
    showStoppage: minute > config.end && stoppage > 0,
    periodLabel: config.label,
    needsStoppageInput: inPeriodMinute >= duration && stoppage === 0,
  };
}

export function formatLiveClock(clock: LiveClockState | null, fallback = 0) {
  if (!clock) return `${fallback}:00`;
  const value = `${clock.minute}:${String(clock.second).padStart(2, '0')}`;
  return clock.showStoppage ? `${value} (+${clock.stoppage})` : value;
}
