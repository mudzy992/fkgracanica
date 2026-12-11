import { dynamicPublicOptionalData as publicOptionalData } from '@/lib/public-data';
import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { mediaUrl } from '../../../lib/media';
import { SafeCmsHtml } from '../../../lib/safe-cms-html';
import { PublicText } from '../../../components/public/PublicText';
import { getRequestPublicLanguage } from '../../../lib/public-language-server';
import { localizeCmsValue } from '../../../lib/cms-localization';

export const revalidate = 60;
export const dynamicParams = true;

type GalleryItem = {
  id: string;
  title: string;
  slug: string;
  description?: string | null;
  photos?: { id: string; path: string; caption?: string | null }[];
};

async function getGallery(slug: string): Promise<GalleryItem | null> {
  const data = await publicOptionalData(`/gallery/slug/${encodeURIComponent(slug)}`, '/gallery/slug/:slug', (v): v is GalleryItem => !!v && typeof v === 'object' && 'id' in v && typeof v.id === 'string' && 'slug' in v && typeof v.slug === 'string' && 'title' in v && typeof v.title === 'string');
  return data ? localizeCmsValue(data, await getRequestPublicLanguage()) as GalleryItem : null;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const g = await getGallery(slug);
  if (!g) {
    return {
      title: (await getRequestPublicLanguage()) === 'en' ? 'Album not found — FK Gračanica' : 'Album nije pronađen — FK Gračanica',
      robots: { index: false, follow: true },
    };
  }
  const canonical = `/galerija/${encodeURIComponent(g.slug)}`;
  return {
    title: g.title,
    description: g.description ?? undefined,
    alternates: { canonical },
    openGraph: {
      type: 'website',
      locale: 'bs_BA',
      siteName: 'FK Gračanica',
      url: canonical,
      title: g.title,
      description: g.description ?? undefined,
    },
    twitter: {
      card: 'summary_large_image',
      title: g.title,
      description: g.description ?? undefined,
    },
  };
}

export default async function GalleryDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const data = await getGallery(slug);

  if (!data) notFound();

  const photos = data.photos ?? [];
  const cover = photos[0]?.path;

  const coverUrl = cover ? mediaUrl(cover, 'medium') : undefined;

  return (
    <div className="min-h-screen bg-background pb-16 text-text">
      <div className="relative overflow-hidden border-b border-border bg-surface-deep">
        {coverUrl ? (
          <Image src={coverUrl} alt="" fill priority sizes="100vw" className="object-cover opacity-30" />
        ) : null}
        <div className="absolute inset-0 bg-gradient-to-t from-background to-transparent" />
        <div className="relative mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
          <Link href="/galerija" className="mb-4 inline-block text-xs text-text-muted hover:text-text">
            ← <PublicText bs="Galerija" en="Gallery" />
          </Link>
          <h1 className="font-display text-display font-bold text-text">{data.title}</h1>
          <p className="mt-2 text-sm text-text-muted">{photos.length} <PublicText bs="fotografija" en="photos" /></p>
        </div>
      </div>

      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        {data.description ? (
          <div className="glass-premium mb-10 rounded-2xl border border-border bg-surface p-6 text-text-muted">
            <SafeCmsHtml html={data.description} />
          </div>
        ) : null}

        {photos.length ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {photos.map((p) => {
              const url = mediaUrl(p.path, 'medium');
              return (
                <figure key={p.id} className="overflow-hidden rounded-xl border border-border bg-surface">
                  {url ? (
                    <div className="relative h-64 w-full">
                      <Image src={url} alt={p.caption ?? ''} fill sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw" className="object-cover" />
                    </div>
                  ) : null}
                  {p.caption ? <figcaption className="p-3 text-xs text-text-muted">{p.caption}</figcaption> : null}
                </figure>
              );
            })}
          </div>
        ) : (
          <p className="py-12 text-center text-text-muted"><PublicText bs="Nema fotografija." en="No photos yet." /></p>
        )}

      </div>
    </div>
  );
}
