import { dynamicPublicOptionalData as publicOptionalData } from '@/lib/public-data';
import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { mediaUrl } from '../../../lib/media';
import { SafeCmsHtml } from '../../../lib/safe-cms-html';
import { PublicText } from '../../../components/public/PublicText';
import { GalleryAlbumBento } from '@/components/public/gallery/GalleryAlbumBento';
import { NewsSectionTitle } from '@/components/news/NewsSectionTitle';
import { ArrowLeft, Images } from 'lucide-react';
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
  const coverUrl = cover ? mediaUrl(cover, 'original') : undefined;

  return <div className="pb-16">
    <header className="relative min-h-[40vh] overflow-hidden md:min-h-[50vh]">
      {coverUrl ? <Image src={coverUrl} alt="" fill priority sizes="100vw" className="absolute inset-0 h-full w-full object-cover" /> : <div className="absolute inset-0 bg-[image:var(--gradient-page-hero)]" />}
      <div className="absolute inset-0 bg-gradient-to-t from-background via-background/75 to-background/25" /><div className="absolute inset-0 bg-gradient-to-r from-background/50 to-transparent" />
      <div className="relative mx-auto flex min-h-[40vh] max-w-6xl flex-col justify-end px-4 pb-10 pt-24 sm:px-6 md:min-h-[50vh] md:pb-14">
        <Link href="/galerija" className="glass-premium absolute left-4 top-6 inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold uppercase tracking-wider text-text-muted transition hover:text-text sm:left-6"><ArrowLeft size={14} />Galerija</Link>
        <div className="space-y-4"><span className="inline-block rounded-full border border-primary/30 bg-primary/10 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-primary-light">Album</span><h1 className="font-display text-3xl font-bold uppercase leading-tight tracking-tight text-text sm:text-4xl md:text-5xl">{data.title}</h1>{photos.length > 0 && <p className="flex items-center gap-2 text-sm text-text-muted"><Images size={14} />{photos.length} {photos.length >= 2 && photos.length <= 4 ? 'fotografije' : 'fotografija'}</p>}</div>
      </div>
    </header>
    <div className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6 sm:py-12">
      {data.description && <div className="glass-premium mb-10 rounded-2xl p-6 sm:p-8"><SafeCmsHtml html={data.description} className="text-base leading-relaxed text-text-muted" /></div>}
      {photos.length > 0 && <section><NewsSectionTitle><PublicText bs="Fotografije" en="Photos" /></NewsSectionTitle><GalleryAlbumBento photos={photos} /></section>}
    </div>
  </div>;
}
