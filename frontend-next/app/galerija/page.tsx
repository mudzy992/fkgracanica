import { publicMetadata } from '@/lib/public-metadata';
import Link from 'next/link';
import { getApiUrl, mediaUrl } from '../../lib/media';
import { PublicText } from '../../components/public/PublicText';
import { getRequestPublicLanguage } from '@/lib/public-language-server';
import { localizeCmsValue } from '@/lib/cms-localization';

export const revalidate = 60;

export async function generateMetadata() {
  return publicMetadata({ bs: 'FK Gračanica — Galerija', en: 'FK Gračanica — Gallery' }, { bs: 'Foto galerije i albumi FK Gračanica', en: 'FK Gračanica photo galleries and albums' });
}

type GalleryItem = {
  id: string;
  title: string;
  slug: string;
  photos?: { id: string; path: string }[];
};

async function getGalleries(): Promise<GalleryItem[]> {
  try {
    const res = await fetch(`${getApiUrl()}/gallery?status=PUBLISHED`, {
      next: { revalidate: 60 },
    });
    if (!res.ok) return [];
    const data = await res.json();
    if (Array.isArray(data)) return data;
    if (data && typeof data === 'object' && 'data' in data && Array.isArray((data as { data: unknown }).data))
      return (data as { data: GalleryItem[] }).data;
    return [];
  } catch {
    return [];
  }
}

export default async function GalerijaPage() {
  const [itemsData, language] = await Promise.all([getGalleries(), getRequestPublicLanguage()]);
  const items = localizeCmsValue(itemsData, language) as GalleryItem[];

  if (!items.length) {
    return (
      <main className="min-h-screen bg-background text-text">
        <div className="border-b border-border bg-surface">
          <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
            <h1 className="font-display text-display font-bold"><PublicText bs="Galerija" en="Gallery" /></h1>
            <p className="mt-2 text-text-muted"><PublicText bs="Foto galerije kluba." en="The club's photo galleries." /></p>
          </div>
        </div>
        <div className="mx-auto max-w-6xl px-4 py-12 text-center text-text-muted">
          <PublicText bs="Galerije trenutno nisu dostupne. Pokušaj ponovo kasnije." en="Galleries are temporarily unavailable. Please try again later." />
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-background text-text">
      <div className="border-b border-border bg-surface">
        <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-12">
          <h1 className="font-display text-display font-bold tracking-tight"><PublicText bs="Galerija" en="Gallery" /></h1>
          <p className="mt-3 text-text-muted"><PublicText bs="Foto galerije i albumi kluba." en="The club's photo galleries and albums." /></p>
        </div>
      </div>
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-4">
          {items.map((g, i) => {
            const cover = g.photos?.[0]?.path;
            const src = cover ? mediaUrl(cover, 'medium') : undefined;
            const count = g.photos?.length ?? 0;
            const span =
              i % 6 === 0
                ? 'col-span-2 row-span-2 min-h-[200px]'
                : i % 6 === 3
                  ? 'col-span-1 row-span-2 min-h-[200px]'
                  : 'min-h-[120px]';
            return (
              <Link
                key={g.id}
                href={`/galerija/${g.slug}`}
                className={`group relative block overflow-hidden rounded-2xl border border-border bg-surface-deep ${span}`}
              >
                {src ? (
                          <img
                    src={src}
                    alt=""
                    className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                  />
                ) : (
                  <div className="absolute inset-0 flex items-center justify-center p-4 text-center text-sm">{g.title}</div>
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-background/95 via-background/30 to-transparent" />
                {count > 0 ? (
                  <span className="absolute right-3 top-3 rounded-full bg-black/40 px-2.5 py-1 text-xs text-white/80">
                    {count} 📷
                  </span>
                ) : null}
                <p className="absolute bottom-0 p-4 text-sm font-bold uppercase text-white group-hover:text-primary-light">
                  {g.title}
                </p>
              </Link>
            );
          })}
        </div>
      </div>
    </main>
  );
}
