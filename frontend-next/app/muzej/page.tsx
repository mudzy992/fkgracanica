import { publicMetadata } from '@/lib/public-metadata';
import { getApiUrl, mediaUrl } from '../../lib/media';
import { PublicText } from '../../components/public/PublicText';
import { getRequestPublicLanguage } from '@/lib/public-language-server';
import { localizeCmsValue } from '@/lib/cms-localization';

export const revalidate = 60;

export async function generateMetadata() {
  return publicMetadata({ bs: 'FK Gračanica — Muzej', en: 'FK Gračanica — Museum' }, { bs: 'Muzej i eksponati FK Gračanica', en: 'The FK Gračanica museum and its exhibits' });
}

type MuseumItem = { id: string; title: string; description?: string | null; year?: number | null; imagePath?: string | null; category?: string };

async function getMuseum(): Promise<MuseumItem[]> {
  try {
    const res = await fetch(`${getApiUrl()}/museum`, { next: { revalidate: 60 } });
    if (!res.ok) return [];
    const d = await res.json();
    if (Array.isArray(d)) return d;
    if (d && typeof d === 'object' && 'data' in d && Array.isArray((d as { data: unknown }).data)) return (d as { data: MuseumItem[] }).data;
    return [];
  } catch { return []; }
}

export default async function MuzejPage() {
  const [itemsData, language] = await Promise.all([getMuseum(), getRequestPublicLanguage()]);
  const items = localizeCmsValue(itemsData, language) as MuseumItem[];

  return (
    <main className="min-h-screen bg-background pb-16 text-text">
      <div className="border-b border-border bg-surface">
        <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
          <h1 className="font-display text-display font-bold"><PublicText bs="Muzej" en="Museum" /></h1>
          <p className="mt-2 text-text-muted"><PublicText bs="Historijski eksponati kluba." en="Historical artefacts from the club." /></p>
        </div>
      </div>
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        {!items.length ? (
          <div className="rounded-xl border border-border bg-surface p-12 text-center text-text-muted">
            <PublicText bs="Trenutno nema dostupnih eksponata." en="There are no artefacts available right now." />
          </div>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((it) => {
              const img = it.imagePath ? mediaUrl(it.imagePath, 'medium') : undefined;
              return (
                <div key={it.id} className="glass-premium overflow-hidden rounded-2xl border border-border bg-surface">
                  {img ? (
                              <img src={img} alt="" className="h-48 w-full object-cover" />
                  ) : (
                    <div className="flex h-48 items-center justify-center bg-surface-deep text-text-muted">{it.title}</div>
                  )}
                  <div className="p-5">
                    <p className="text-xs text-text-muted">
                      {it.year ?? '—'} {it.category ? `· ${it.category}` : ''}
                    </p>
                    <h3 className="font-display mt-1 font-bold text-white">{it.title}</h3>
                    {it.description ? <p className="mt-2 line-clamp-3 text-sm text-text-muted">{it.description}</p> : null}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </main>
  );
}
