import { dynamicPublicList as publicList } from '@/lib/public-data';
import { staticPublicMetadata } from '@/lib/public-metadata';
import { localizeCmsValue } from '@/lib/cms-localization';
import { HallOfFameCinematicHero } from '@/components/public/hall-of-fame/HallOfFameCinematicHero';
import { HallCollection } from '@/components/public/hall-of-fame/HallCollection';
import { groupHallByYear, type HallEntry } from '@/lib/hall-of-fame';

export const dynamic = 'force-dynamic';

export const metadata = staticPublicMetadata(
  { bs: 'FK Gračanica — Kuća slavnih', en: 'FK Gračanica — Hall of Fame' },
  { bs: 'Legende FK Gračanica', en: 'FK Gračanica legends' },
  { alternates: { canonical: '/o-klubu/kuca-slavnih' } },
);


async function getHof(): Promise<HallEntry[]> {
  return publicList<HallEntry>('/hall-of-fame', '/hall-of-fame');
}

export default async function KucaSlavnihPage() {
  const entriesData = await getHof();
  const entries = localizeCmsValue(entriesData, 'bs') as HallEntry[];

  return (
    <div className="overflow-hidden bg-[linear-gradient(180deg,#030712_0%,#0b1220_42%,#161006_100%)] pb-16 sm:pb-20">
      <HallOfFameCinematicHero totalCount={entries.length} yearCount={groupHallByYear(entries).length} />
      <HallCollection entries={entries} />
    </div>
  );
}
