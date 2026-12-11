import { dynamicPublicList as publicList } from '@/lib/public-data';
import Image from 'next/image';
import { staticPublicMetadata } from '@/lib/public-metadata';
import { mediaUrl } from '../../../lib/media';
import { PublicText } from '../../../components/public/PublicText';
import { localizeCmsValue } from '@/lib/cms-localization';
import { HallOfFameCinematicHero } from '@/components/public/hall-of-fame/HallOfFameCinematicHero';

export const dynamic = 'force-dynamic';

export const metadata = staticPublicMetadata(
  { bs: 'FK Gračanica — Kuća slavnih', en: 'FK Gračanica — Hall of Fame' },
  { bs: 'Legende FK Gračanica', en: 'FK Gračanica legends' },
  { alternates: { canonical: '/o-klubu/kuca-slavnih' } },
);

type HofEntry = { id: string; name: string; years?: string | null; bio?: string | null; photoPath?: string | null; imagePath?: string | null };

async function getHof(): Promise<HofEntry[]> {
  return publicList<HofEntry>('/hall-of-fame', '/hall-of-fame');
}

export default async function KucaSlavnihPage() {
  const entriesData = await getHof();
  const entries = localizeCmsValue(entriesData, 'bs') as HofEntry[];

  return (
    <div className="overflow-hidden bg-[linear-gradient(180deg,#030712_0%,#0b1220_42%,#161006_100%)] pb-16 sm:pb-20">
      <HallOfFameCinematicHero totalCount={entries.length} yearCount={new Set(entries.map(entry => entry.years?.match(/\d{4}/)?.[0] ?? '')).size} />
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        {!entries.length ? (
          <div className="rounded-xl border border-border bg-surface p-12 text-center text-text-muted">
            <PublicText bs="Sadržaj trenutno nije dostupan." en="Content is temporarily unavailable." />
          </div>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {entries.map((e) => {
              const img = e.photoPath ?? e.imagePath;
              const url = img ? mediaUrl(img, 'medium') : undefined;
              return (
                <div key={e.id} className="glass-premium overflow-hidden rounded-2xl border border-border bg-surface">
                  {url ? (
                    <div className="relative h-48 w-full">
                      <Image src={url} alt={e.name} fill sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw" className="object-cover" />
                    </div>
                  ) : (
                    <div className="flex h-48 items-center justify-center bg-surface-deep text-2xl">{e.name[0]}</div>
                  )}
                  <div className="p-5">
                    <h2 className="font-display text-lg font-bold text-text">{e.name}</h2>
                    {e.years ? <p className="text-xs text-text-muted">{e.years}</p> : null}
                    {e.bio ? <p className="mt-2 line-clamp-3 text-sm text-text-muted">{e.bio}</p> : null}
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
