import { dynamicPublicList as publicList } from '@/lib/public-data';
import { staticPublicMetadata } from '@/lib/public-metadata';
import { localizeCmsValue } from '@/lib/cms-localization';
import { MuseumCinematicHero } from '@/components/public/museum/MuseumCinematicHero';
import { MuseumCollection, type MuseumItem } from '@/components/public/museum/MuseumCollection';

export const dynamic = 'force-dynamic';

export const metadata = staticPublicMetadata(
  { bs: 'FK Gračanica — Muzej', en: 'FK Gračanica — Museum' },
  { bs: 'Muzej i eksponati FK Gračanica', en: 'The FK Gračanica museum and its exhibits' },
  { alternates: { canonical: '/muzej' } },
);


async function getMuseum(): Promise<MuseumItem[]> {
  return publicList<MuseumItem>('/museum', '/museum');
}

export default async function MuzejPage() {
  const itemsData = await getMuseum();
  const items = localizeCmsValue(itemsData, 'bs') as MuseumItem[];

  return (
    <div className="pb-16 sm:pb-20">
      <MuseumCinematicHero totalCount={items.length} yearCount={new Set(items.flatMap(item => item.year == null ? [] : [item.year])).size} categoryCount={new Set(items.flatMap(item => item.category ? [item.category] : [])).size} />
      <MuseumCollection items={items} />
    </div>
  );
}
