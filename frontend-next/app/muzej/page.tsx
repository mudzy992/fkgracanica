import Image from 'next/image';
import { staticPublicMetadata } from '@/lib/public-metadata';
import { getApiUrl, mediaUrl } from '../../lib/media';
import { PublicText } from '../../components/public/PublicText';
import { localizeCmsValue } from '@/lib/cms-localization';

export const revalidate = 60;

export const metadata = staticPublicMetadata(
  { bs: 'FK Gračanica — Muzej', en: 'FK Gračanica — Museum' },
  { bs: 'Muzej i eksponati FK Gračanica', en: 'The FK Gračanica museum and its exhibits' },
  { alternates: { canonical: '/muzej' } },
);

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
  const itemsData = await getMuseum();
  const items = localizeCmsValue(itemsData, 'bs') as MuseumItem[];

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
                    <div className="relative h-48 w-full">
                      <Image src={img} alt="" fill sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw" className="object-cover" />
                    </div>
                  ) : (
                    <div className="flex h-48 items-center justify-center bg-surface-deep text-text-muted">{it.title}</div>
                  )}
                  <div className="p-5">
                    <p className="text-xs text-text-muted">
                      {it.year ?? '—'} {it.category ? `· ${it.category}` : ''}
                    </p>
                    <h2 className="font-display mt-1 text-lg font-bold text-text">{it.title}</h2>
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
