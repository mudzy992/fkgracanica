/** Vite's numeric date layout, with a fixed public-site timezone for SSR and hydration. */
export function formatSarajevoDate(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  const parts = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Sarajevo', day: '2-digit', month: '2-digit', year: 'numeric' }).formatToParts(date);
  const part = (type: string) => parts.find(p => p.type === type)?.value ?? '';
  return `${part('day')}.${part('month')}.${part('year')}`;
}

/** Vite date and time layout with the public site's fixed timezone. */
export function formatSarajevoDateTime(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  const time = new Intl.DateTimeFormat('bs-BA', { timeZone: 'Europe/Sarajevo', hour: '2-digit', minute: '2-digit' }).format(date);
  return `${formatSarajevoDate(value)} ${time}`;
}
