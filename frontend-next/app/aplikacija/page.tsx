import { InstallGuide } from '@/components/public/app-download/InstallGuide';
import { DownloadQr } from '@/components/public/app-download/DownloadQr';
import { publicMetadata } from '@/lib/public-metadata';
import { dynamicPublicOptionalData as publicOptionalData } from '@/lib/public-data';
import { PublicText } from '../../components/public/PublicText';
import { getRequestPublicLanguage } from '@/lib/public-language-server';
import { localizeCmsValue } from '@/lib/cms-localization';

export const revalidate = 60;

export async function generateMetadata() {
  return publicMetadata(
    { bs: 'FK Gračanica — Aplikacija', en: 'FK Gračanica — App' },
    { bs: 'Preuzmi mobilnu aplikaciju FK Gračanica', en: 'Download the FK Gračanica mobile app' },
    { alternates: { canonical: '/aplikacija' } },
  );
}

type LatestRelease = { version: string; apkSizeBytes: number; releaseNotes?: string | null };

async function getLatest(): Promise<LatestRelease | null> {
  return publicOptionalData('/public/app-releases/android/latest', '/public/app-releases/android/latest', (v): v is LatestRelease => !!v && typeof v === 'object' && 'version' in v && typeof v.version === 'string' && 'apkSizeBytes' in v && typeof v.apkSizeBytes === 'number');
}

export default async function AplikacijaPage() {
  const [latestData, language] = await Promise.all([getLatest(), getRequestPublicLanguage()]);
  const latest = latestData ? localizeCmsValue(latestData, language) as LatestRelease : null;
  const downloadUrl = '/api/backend/public/app-releases/android/latest/download';

  return (
    <div className="pb-16">
      <header className="border-b border-[var(--border-subtle)] bg-[image:var(--gradient-page-hero)]"><div className="mx-auto max-w-6xl px-4 py-12 text-center sm:px-6 sm:py-16 md:py-20"><p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent sm:text-sm"><PublicText bs="Aplikacija" en="App" /></p><h1 className="font-display mt-2 text-3xl font-bold tracking-tight text-text sm:mt-3 sm:text-4xl md:text-5xl"><PublicText bs="Android aplikacija" en="Android app" /></h1><p className="mx-auto mt-3 max-w-2xl text-base text-text-muted sm:mt-4 sm:text-lg"><PublicText bs="Preuzmite APK i slijedite korake. Dozvolu za nepoznate izvore uključite tek ako Android blokira instalaciju." en="Download the APK and follow the steps. Enable unknown sources only if Android blocks the install." /></p></div></header>
      <div className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
        {!latest ? <p className="py-16 text-center text-text-muted"><PublicText bs="Trenutno nema objavljene verzije aplikacije." en="There is no published app version right now." /></p> : <div className="space-y-8"><div className="glass-card flex flex-col gap-4 rounded-2xl border border-[var(--border-subtle)] p-6 shadow-sm sm:flex-row sm:items-center sm:justify-between sm:p-8"><div><p className="font-display text-lg font-bold text-text"><PublicText bs={`Verzija ${latest.version}`} en={`Version ${latest.version}`} /></p><p className="mt-1 text-sm text-text-muted">{Math.max(1, Math.round(latest.apkSizeBytes / (1024 * 1024)))} MB</p>{latest.releaseNotes && <p className="mt-3 max-w-xl text-sm text-text-muted">{latest.releaseNotes}</p>}</div><div className="flex shrink-0 flex-col items-center gap-4 sm:items-end"><a href={downloadUrl} className="inline-flex h-11 items-center justify-center rounded-lg bg-primary px-6 text-sm font-medium text-white hover:bg-primary-light"><PublicText bs="Preuzmi APK" en="Download APK" /></a><DownloadQr /></div></div><InstallGuide version={latest.version} /></div>}
      </div>
    </div>
  );
}
