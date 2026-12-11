/** Vite countdown: elapsed days stay in the hour field. */
export function prematchCountdown(milliseconds: number): { started: boolean; text: string } | null {
  if (!Number.isFinite(milliseconds)) return null;
  const diff = Math.max(0, milliseconds);
  const hours = Math.floor(diff / 3_600_000);
  const minutes = Math.floor((diff % 3_600_000) / 60_000);
  const seconds = Math.floor((diff % 60_000) / 1000);
  return { started: diff <= 0, text: [hours, minutes, seconds].map((value) => String(value).padStart(2, '0')).join(':') };
}
