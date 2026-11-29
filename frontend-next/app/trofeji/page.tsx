import { publicMetadata } from '@/lib/public-metadata';
import { getApiUrl, mediaUrl } from '../../lib/media';
import { splitFeaturedTrophy } from '../../lib/trophy-utils';
import { PublicText } from '../../components/public/PublicText';
import { getRequestPublicLanguage } from '@/lib/public-language-server';
import { localizeCmsValue } from '@/lib/cms-localization';

export const revalidate = 60;

export async function generateMetadata() {
  return publicMetadata({ bs: 'FK Gračanica — Trofeji', en: 'FK Gračanica — Trophies' }, { bs: 'Trofeji i uspjesi FK Gračanica', en: 'FK Gračanica trophies and achievements' });
}

type Trophy = {
  id: string;
  name: string;
  year: number;
  competition?: string | null;
  imagePath?: string | null;
  description?: string | null;
  featured?: boolean;
};

async function getTrophies(): Promise<Trophy[]> {
  try {
    const res = await fetch(`${getApiUrl()}/trophies`, { next: { revalidate: 60 } });
    if (!res.ok) return [];
    const data = await res.json();
    if (Array.isArray(data)) return data;
    if (data && typeof data === 'object' && 'data' in data && Array.isArray((data as { data: unknown }).data))
      return (data as { data: Trophy[] }).data;
    return [];
  } catch {
    return [];
  }
}

export default async function TrofejiPage() {
  const [trophiesData, language] = await Promise.all([getTrophies(), getRequestPublicLanguage()]);
  const trophies = localizeCmsValue(trophiesData, language) as Trophy[];
  const { featured, rest } = splitFeaturedTrophy(trophies);

  if (!trophies.length) {
    return (
      <main className="min-h-screen bg-background text-text">
        <div className="border-b border-border bg-surface">
          <div className="mx-auto max-w-6xl px-4 py-10">
            <h1 className="font-display text-display font-bold"><PublicText bs="Trofeji" en="Trophies" /></h1>
          </div>
        </div>
        <div className="mx-auto max-w-6xl px-4 py-12 text-center text-text-muted">
          <PublicText bs="Klupski trofeji i uspjesi uskoro će biti dostupni." en="Club trophies and achievements will be available soon." />
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-background pb-16 text-text">
      <div className="border-b border-border bg-surface">
        <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-12">
          <p className="text-xs font-mono text-text-muted">
            <PublicText bs={`${trophies.length} trofeja`} en={`${trophies.length} trophies`} />
          </p>
          <h1 className="font-display text-display font-bold tracking-tight"><PublicText bs="Trofeji" en="Trophies" /></h1>
          <p className="mt-2 text-text-muted"><PublicText bs="Ponos kluba kroz godine." en="The club’s pride through the years." /></p>
        </div>
      </div>

      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        {featured ? (
          <div className="glass-premium mb-10 overflow-hidden rounded-3xl border border-border bg-surface">
            <div className="grid gap-6 p-6 sm:grid-cols-2 sm:p-8">
              {featured.imagePath ? (
                      <img src={mediaUrl(featured.imagePath, 'medium') ?? ''} alt="" className="h-64 w-full rounded-2xl object-contain bg-surface-deep p-4" />
              ) : (
                <div className="flex h-64 items-center justify-center rounded-2xl bg-primary/10 font-display text-5xl font-bold text-primary-light">
                  {featured.year}
                </div>
              )}
              <div>
                <p className="text-sm font-semibold uppercase tracking-wider text-primary-light">
                  {featured.year} · {featured.competition ?? <PublicText bs="Trofej" en="Trophy" />}
                </p>
                <h2 className="font-display mt-2 text-h1 font-bold">{featured.name}</h2>
                {featured.description ? (
                  <p className="mt-4 text-text-muted">{featured.description}</p>
                ) : null}
              </div>
            </div>
          </div>
        ) : null}

        {rest.length ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {rest.map((t) => (
              <div key={t.id} className="glass-premium rounded-2xl border border-border bg-surface p-5">
                <div className="flex gap-4">
                  {t.imagePath ? (
                              <img src={mediaUrl(t.imagePath, 'thumb') ?? ''} alt="" className="h-16 w-16 object-contain" />
                  ) : (
                    <div className="flex h-16 w-16 items-center justify-center rounded-full bg-primary/20 text-primary-light">
                      {t.year}
                    </div>
                  )}
                  <div>
                    <p className="font-display font-bold text-primary-light">{t.year}</p>
                    <p className="font-semibold text-white">{t.name}</p>
                    {t.competition ? <p className="text-sm text-text-muted">{t.competition}</p> : null}
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : null}

        <p className="mt-10 text-center text-xs font-mono text-text-muted">
          <PublicText bs={`${trophies.length} trofeja`} en={`${trophies.length} trophies`} />
        </p>
      </div>
    </main>
  );
}
