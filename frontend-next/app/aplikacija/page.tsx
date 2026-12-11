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
    <div className="min-h-screen bg-background pb-16 text-text">
      <div className="border-b border-border bg-surface">
        <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
          <h1 className="font-display text-display font-bold"><PublicText bs="Aplikacija" en="App" /></h1>
          <p className="mt-2 text-text-muted"><PublicText bs="Mobilna aplikacija FK Gračanica za Android." en="The FK Gračanica mobile app for Android." /></p>
        </div>
      </div>
      <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
        {!latest ? (
          <div className="rounded-xl border border-border bg-surface p-12 text-center text-text-muted">
            <PublicText bs="Nova verzija aplikacije trenutno nije dostupna." en="A new app release is not available right now." />
          </div>
        ) : (
          <div className="glass-premium rounded-2xl border border-border bg-surface p-6 sm:p-8">
            <p className="font-display text-lg font-bold">Verzija {latest.version}</p>
            <p className="text-sm text-text-muted">
              <PublicText bs="Veličina:" en="Size:" /> {Math.max(1, Math.round(latest.apkSizeBytes / (1024 * 1024)))} MB
            </p>
            {latest.releaseNotes ? <p className="mt-3 text-sm text-text-muted">{latest.releaseNotes}</p> : null}
            <a
              href={downloadUrl}
              className="mt-6 inline-flex rounded-lg bg-primary px-6 py-3 text-sm font-semibold text-white"
            >
              <PublicText bs="Preuzmi APK" en="Download APK" />
            </a>
          </div>
        )}
      </div>
    </div>
  );
}
