import { dynamicPublicList as publicList } from '@/lib/public-data';
import { TrophiesCinematicHero } from '@/components/public/trophies/TrophiesCinematicHero';
import Image from 'next/image';
import { staticPublicMetadata } from '@/lib/public-metadata';
import { mediaUrl } from '../../lib/media';
import { splitFeaturedTrophy } from '../../lib/trophy-utils';
import { PublicText } from '../../components/public/PublicText';
import { localizeCmsValue } from '@/lib/cms-localization';
import { SafeCmsHtml } from '@/lib/safe-cms-html';
import { NewsSectionTitle } from '@/components/news/NewsSectionTitle';

export const dynamic = 'force-dynamic';

export const metadata = staticPublicMetadata(
  { bs: 'FK Gračanica — Trofeji', en: 'FK Gračanica — Trophies' },
  { bs: 'Trofeji i uspjesi FK Gračanica', en: 'FK Gračanica trophies and achievements' },
  { alternates: { canonical: '/trofeji' } },
);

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
  return publicList<Trophy>('/trophies', '/trophies');
}

export default async function TrofejiPage() {
  const trophiesData = await getTrophies();
  const trophies = localizeCmsValue(trophiesData, 'bs') as Trophy[];
  const { featured, rest } = splitFeaturedTrophy(trophies);
  const hero = <TrophiesCinematicHero total={trophies.length} year={featured?.year} competitions={new Set(trophies.map(t => t.competition).filter(Boolean)).size} />;

  return (
    <div className="pb-16 sm:pb-20">
      {hero}
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-12">
        {featured ? <>
          <article className="border-gradient-club glass-premium glow-blue relative overflow-hidden rounded-3xl p-8 md:p-12">
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-primary/10 via-transparent to-primary-light/5" />
            <div className="pointer-events-none absolute -right-20 -top-20 h-56 w-56 rounded-full bg-primary-light/10 blur-3xl" />
            <div className="relative grid items-center gap-8 lg:grid-cols-2">
              <div className="flex justify-center">{featured.imagePath && mediaUrl(featured.imagePath, 'original') ? <Image src={mediaUrl(featured.imagePath, 'original')!} alt={featured.name} width={320} height={288} priority className="max-h-72 w-auto object-contain drop-shadow-2xl" /> : <div className="flex h-52 w-52 items-center justify-center rounded-full bg-gradient-to-br from-primary-light to-primary text-6xl font-bold text-white shadow-xl">{featured.year}</div>}</div>
              <div className="text-center md:text-left"><p className="text-xs font-semibold uppercase tracking-[0.25em] text-primary-light">Najveći uspjeh</p><p className="mt-2 font-display text-5xl font-bold tracking-tight text-gradient-club md:text-6xl">{featured.year}</p><h2 className="mt-3 text-2xl font-bold text-text md:text-3xl">{featured.name}</h2>{featured.competition && <p className="mt-2 text-lg font-medium text-primary-light">{featured.competition}</p>}{featured.description && <SafeCmsHtml html={featured.description} className="rich-content mt-5 text-base text-text-muted" />}</div>
            </div>
          </article>
          {rest.length > 0 && <section className="pt-10 sm:pt-12"><NewsSectionTitle><PublicText bs="Ostali trofeji" en="Other trophies" /></NewsSectionTitle><div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{rest.map(t => <div key={t.id} className="glass-premium card-lift h-full overflow-hidden rounded-2xl p-5"><div className="flex gap-4">{t.imagePath && mediaUrl(t.imagePath, 'thumb') ? <Image src={mediaUrl(t.imagePath, 'thumb')!} alt="" width={64} height={64} className="h-16 w-16 shrink-0 object-contain" /> : <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-primary/30 font-display text-lg font-bold text-primary-light">{t.year}</div>}<div className="min-w-0"><p className="font-display text-xl font-bold text-primary-light">{t.year}</p><p className="font-semibold text-text">{t.name}</p>{t.competition && <p className="text-sm text-text-muted">{t.competition}</p>}</div></div></div>)}</div></section>}
        </> : <p className="py-16 text-center text-text-muted"><PublicText bs="Nema trofeja." en="No trophies." /></p>}
      </div>
    </div>
  );
}
