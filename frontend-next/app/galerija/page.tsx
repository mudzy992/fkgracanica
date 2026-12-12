import { dynamicPublicList as publicList } from '@/lib/public-data';
import { staticPublicMetadata } from '@/lib/public-metadata';
import { getRequestPublicLanguage } from '@/lib/public-language-server';
import { localizeCmsValue } from '@/lib/cms-localization';
import { PublicText } from '@/components/public/PublicText';
import { GalleryListBento, type GalleryListItem } from '@/components/public/gallery/GalleryListBento';

export const dynamic = 'force-dynamic';
export const metadata = staticPublicMetadata(
  { bs: 'FK Gračanica — Galerija', en: 'FK Gračanica — Gallery' },
  { bs: 'Foto galerije i albumi FK Gračanica', en: 'FK Gračanica photo galleries and albums' },
  { alternates: { canonical: '/galerija' } },
);

export default async function GalerijaPage() {
  const [data, language] = await Promise.all([publicList<GalleryListItem>('/gallery?status=PUBLISHED', '/gallery'), getRequestPublicLanguage()]);
  const items = localizeCmsValue(data, language) as GalleryListItem[];
  return <div className="pb-16"><header className="border-b border-[var(--border-subtle)] bg-[image:var(--gradient-page-hero)]"><div className="mx-auto max-w-6xl px-4 text-center sm:px-6 py-12 sm:py-16 md:py-20"><p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent sm:text-sm"><PublicText bs="Mediji" en="Media" /></p><h1 className="font-display mt-2 text-3xl font-bold tracking-tight text-text sm:mt-3 sm:text-4xl md:text-5xl"><PublicText bs="Galerija" en="Gallery" /></h1><p className="mx-auto mt-3 max-w-2xl text-base text-text-muted sm:mt-4 sm:text-lg"><PublicText bs="Fotografije s utakmica, događaja i iza kulisa." en="Photos from matches, events and behind the scenes." /></p></div></header>
    <div className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6 sm:py-12">{items.length ? <GalleryListBento items={items} /> : <p className="py-16 text-center text-text-muted"><PublicText bs="Nema objavljenih galerija." en="No published galleries." /></p>}</div>
  </div>;
}
