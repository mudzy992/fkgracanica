// Format once on the server and send both languages as part of the match
// snapshot. Re-formatting during hydration depends on the browser's ICU and
// timezone and can produce different text from the server's HTML.
export function matchDateLabels(iso: string): { bs: string; en: string } {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return { bs: '', en: '' };
  const options: Intl.DateTimeFormatOptions = {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: 'Europe/Sarajevo',
  };
  return {
    bs: new Intl.DateTimeFormat('bs-BA', options).format(date),
    en: new Intl.DateTimeFormat('en-GB', options).format(date),
  };
}
