import { dynamicPublicList as publicList } from '@/lib/public-data';
import Image from 'next/image';
import { staticPublicMetadata } from '@/lib/public-metadata';
import { mediaUrl } from '../../lib/media';
import { PublicText } from '../../components/public/PublicText';
import { localizeCmsValue } from '@/lib/cms-localization';
import { MuseumCinematicHero } from '@/components/public/museum/MuseumCinematicHero';

export const dynamic = 'force-dynamic';

export const metadata = staticPublicMetadata(
  { bs: 'FK Gračanica — Muzej', en: 'FK Gračanica — Museum' },
  { bs: 'Muzej i eksponati FK Gračanica', en: 'The FK Gračanica museum and its exhibits' },
  { alternates: { canonical: '/muzej' } },
);

type MuseumItem = { id: string; title: string; description?: string | null; year?: number | null; imagePath?: string | null; category?: string };

async function getMuseum(): Promise<MuseumItem[]> {
  return publicList<MuseumItem>('/museum', '/museum');
}

export default async function MuzejPage() {
  const itemsData = await getMuseum();
  const items = localizeCmsValue(itemsData, 'bs') as MuseumItem[];

  return (
    <div className="pb-16 sm:pb-20">
      <MuseumCinematicHero totalCount={items.length} yearCount={new Set(items.flatMap(item => item.year == null ? [] : [item.year])).size} categoryCount={new Set(items.flatMap(item => item.category ? [item.category] : [])).size} />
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
    </div>
  );
}
