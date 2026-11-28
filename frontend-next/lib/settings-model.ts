export type SettingsScope = 'public' | 'private';
export type SettingsGroup = { id: string; title: string; description?: string; prefixes: string[]; scope: SettingsScope };
export type SettingsModule = { key: string; label: string; scope: SettingsScope; description: string; requires: string[] };

export const SETTINGS_MODULES: SettingsModule[] = [
  { key: 'modules.news', label: 'Vijesti', scope: 'public', description: 'Javne vijesti i admin modul', requires: [] },
  { key: 'modules.gallery', label: 'Galerija', scope: 'public', description: 'Foto galerije', requires: [] },
  { key: 'modules.cms', label: 'CMS stranice', scope: 'public', description: 'Page builder i meni', requires: [] },
  { key: 'modules.media', label: 'Medijska biblioteka', scope: 'public', description: 'Upload i odabir medija', requires: [] },
  { key: 'modules.timeline', label: 'Vremenska linija', scope: 'public', description: 'Historija kluba', requires: [] },
  { key: 'modules.clubs', label: 'Klub i kadar', scope: 'public', description: 'Timovi, igrači i formacija', requires: [] },
  { key: 'modules.competitions', label: 'Takmičenja i utakmice', scope: 'public', description: 'Liga, kola i raspored', requires: [] },
  { key: 'feature.live', label: 'Live centar', scope: 'private', description: 'Komentator i live odobrenje', requires: ['modules.competitions'] },
  { key: 'modules.sponsors', label: 'Sponzori', scope: 'public', description: 'Sponzori kluba', requires: [] },
  { key: 'modules.trophies', label: 'Trofeji', scope: 'public', description: 'Trofeji i plasmani', requires: [] },
  { key: 'modules.hallOfFame', label: 'Hall of Fame', scope: 'public', description: 'Zaslužni igrači', requires: [] },
  { key: 'modules.museum', label: 'Muzej', scope: 'public', description: 'Eksponati muzeja', requires: [] },
  { key: 'modules.ticketing', label: 'Ulaznice', scope: 'public', description: 'Prodaja ulaznica', requires: [] },
  { key: 'feature.membership', label: 'Članstvo', scope: 'private', description: 'Članarine i kartice', requires: [] },
  { key: 'modules.contact', label: 'Kontakt', scope: 'public', description: 'Kontakt forma', requires: [] },
  { key: 'modules.newsletter', label: 'Newsletter', scope: 'public', description: 'Pretplata na vijesti', requires: [] },
  { key: 'feature.showcaseMode', label: 'Prezentacija / u izradi', scope: 'private', description: 'Prikazuje prezentacijsku stranicu umjesto portala. Administracija i prijava ostaju dostupne.', requires: [] },
];

export const SETTINGS_GROUPS: SettingsGroup[] = [
  { id: 'identity', title: 'Identitet kluba', prefixes: ['club.'], scope: 'public' },
  { id: 'contact', title: 'Kontakt podaci', description: 'Prikaz na javnom sajtu i u podnožju', prefixes: ['contact.'], scope: 'public' },
  { id: 'seo', title: 'SEO', prefixes: ['seo.'], scope: 'public' },
  { id: 'showcase', title: 'Prezentacija', description: 'Napomena na stranici „u izradi” / /platforma', prefixes: ['showcase.'], scope: 'public' },
  { id: 'live', title: 'Live centar', description: 'Javne postavke za live stranicu', prefixes: ['live.prematchAudioUrl'], scope: 'public' },
  { id: 'smtp', title: 'Email (SMTP)', prefixes: ['smtp.', 'newsletter.blastEnabled'], scope: 'private' },
  { id: 'system', title: 'Sistem', prefixes: ['upload.'], scope: 'private' },
];

export const SETTING_LABELS: Record<string, string> = {
  'club.name': 'Naziv kluba', 'club.tagline': 'Slogan kluba', 'club.crestUrl': 'Grb kluba',
  'contact.email': 'Kontakt email', 'contact.phone': 'Kontakt telefon', 'contact.address': 'Adresa kluba',
  'seo.title': 'SEO naslov', 'seo.description': 'SEO opis', 'seo.robotsIndex': 'Dozvoli indeksiranje u pretraživačima',
  'seo.twitterHandle': 'Twitter/X handle kluba', 'smtp.host': 'SMTP host', 'smtp.port': 'SMTP port',
  'smtp.user': 'SMTP korisničko ime', 'smtp.pass': 'SMTP lozinka', 'smtp.from': 'SMTP pošiljalac (from)',
  'smtp.secure': 'SMTP TLS/SSL', 'newsletter.blastEnabled': 'Newsletter kampanje',
  'live.prematchAudioUrl': 'Pre-match audio (YouTube)', 'upload.maxSizeMb': 'Maks. veličina uploada (MB)',
  'showcase.launchNote': 'Napomena o lansiranju',
};

export const SETTING_DESCRIPTIONS: Record<string, string> = {
  'club.name': 'Prikazuje se u headeru, podnožju i SEO naslovu.',
  'club.tagline': 'Kratki slogan kluba na javnom sajtu.',
  'club.crestUrl': 'PNG grb — logo u headeru i favicon preglednika.',
  'contact.email': 'Javni email na kontakt stranici i u podnožju.',
  'contact.phone': 'Javni telefon na kontakt stranici i u podnožju.',
  'contact.address': 'Adresa kluba na javnom sajtu.',
  'seo.title': 'Zadani naslov stranice za pretraživače.',
  'seo.description': 'Zadani opis stranice za pretraživače i dijeljenje.',
  'smtp.host': 'Adresa SMTP servera za slanje emaila.', 'smtp.port': 'Port SMTP servera (npr. 587 ili 465).',
  'smtp.user': 'Korisničko ime SMTP računa.', 'smtp.pass': 'Lozinka SMTP računa. Nije vidljiva javnosti.',
  'smtp.from': 'Adresa pošiljaoca u odlaznim emailovima.', 'smtp.secure': 'Uključi TLS/SSL za SMTP vezu.',
  'newsletter.blastEnabled': 'Omogućava slanje kampanja svim aktivnim pretplatnicima. SMTP mora biti podešen.',
  'live.prematchAudioUrl': 'YouTube link pozadinske muzike na live stranici dok je utakmica zakazana.',
  'upload.maxSizeMb': 'Maksimalna veličina fajla pri uploadu u medijsku biblioteku.',
  'showcase.launchNote': 'Kratka napomena na prezentacijskoj stranici dok je portal u izradi.',
};

const MODULE_KEYS = new Set(SETTINGS_MODULES.map((module) => module.key));
const HIDDEN_PREFIXES = ['ticketing.', 'payments.'];
const HIDDEN_KEYS = new Set(['membership.onlineEnabled', 'membership.annualPrice']);
export function isSettingsModuleKey(key: string) { return MODULE_KEYS.has(key); }
export function settingsFieldKeys(values: Record<string, string>, group: SettingsGroup) {
  return Object.keys(values).filter((key) => !isSettingsModuleKey(key) && !HIDDEN_KEYS.has(key) && !HIDDEN_PREFIXES.some((prefix) => key.startsWith(prefix)) && group.prefixes.some((prefix) => key === prefix || key.startsWith(prefix)));
}
export function settingsModuleBlockReason(key: string, turnOn: boolean, values: Record<string, string>): string | null {
  const module = SETTINGS_MODULES.find((candidate) => candidate.key === key);
  if (!module) return null;
  if (!turnOn) {
    const dependent = SETTINGS_MODULES.find((candidate) => candidate.requires.includes(key) && values[candidate.key] !== 'false');
    return dependent ? `Isključite prvo „${dependent.label}” (ovisi o „${module.label}”).` : null;
  }
  const requiredKey = module.requires.find((required) => values[required] === 'false');
  const required = SETTINGS_MODULES.find((candidate) => candidate.key === requiredKey);
  return required ? `Uključite prvo „${required.label}”.` : null;
}
export function isInvalidChangedYouTubeUrl(value: string | undefined, previous?: string) {
  if (value == null || value === (previous ?? '')) return false;
  if (!value.trim()) return false;
  try {
    const url = new URL(value.trim());
    if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password) return true;
    let id: string | undefined;
    if (url.hostname === 'youtu.be' || url.hostname === 'www.youtu.be') id = /^\/([^/]+)\/?$/.exec(url.pathname)?.[1];
    else if (url.hostname === 'youtube.com' || url.hostname.endsWith('.youtube.com')) {
      id = /^\/watch\/?$/.test(url.pathname) ? url.searchParams.get('v') ?? undefined : /^\/(?:embed|live|shorts)\/([^/]+)\/?$/.exec(url.pathname)?.[1];
    }
    return !id || !/^[\w-]{11}$/.test(id);
  } catch { return true; }
}
export function settingInputType(key: string) {
  if (['seo.robotsIndex', 'smtp.secure', 'newsletter.blastEnabled'].includes(key)) return 'boolean';
  if (['smtp.port', 'upload.maxSizeMb'].includes(key)) return 'number';
  if (key === 'smtp.pass') return 'password';
  return 'text';
}
