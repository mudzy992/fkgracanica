import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowLeft, Clock } from 'lucide-react';
import { notFound } from 'next/navigation';
import { getPublicEnv } from '@/lib/env';
import { buildArticleLd, serializeJsonLd } from '@/lib/seo-json-ld';
import { mediaUrl } from '../../../lib/media';
import { formatDate } from '../../../lib/utils';
import { getNewsBySlug } from '../../../lib/news';
import { SafeCmsHtml } from '../../../lib/safe-cms-html';
import { toSafeVideoEmbedUrl } from '../../../lib/security';
import { PublicText } from '../../../components/public/PublicText';
import { getRequestPublicLanguage } from '../../../lib/public-language-server';
import { localizeCmsValue } from '../../../lib/cms-localization';

export const revalidate = 60;
export const dynamicParams = true;

async function getLocalizedNews(slug: string) {
  const [item, language] = await Promise.all([getNewsBySlug(slug), getRequestPublicLanguage()]);
  return item ? localizeCmsValue(item, language) as NonNullable<typeof item> : null;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const item = await getLocalizedNews(slug);
  if (!item) {
    const language = await getRequestPublicLanguage();
    return {
      title: language === 'en' ? 'News story not found — FK Gračanica' : 'Vijest nije pronađena — FK Gračanica',
      robots: { index: false, follow: true },
    };
  }
  const title = item.seoTitle ?? item.title;
  const description = item.seoDesc ?? item.excerpt ?? undefined;
  const canonical = `/vijesti/${encodeURIComponent(item.slug)}`;
  const image = item.coverPath ? mediaUrl(item.coverPath, 'medium') : undefined;
  return {
    title,
    description,
    alternates: { canonical },
    openGraph: {
      type: 'article',
      locale: 'bs_BA',
      siteName: 'FK Gračanica',
      url: canonical,
      title,
      description,
      images: image ? [image] : undefined,
      publishedTime: item.publishedAt ?? undefined,
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: image ? [image] : undefined,
    },
  };
}

export default async function NewsDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [data, language] = await Promise.all([getLocalizedNews(slug), getRequestPublicLanguage()]);

  if (!data) notFound();

  const cover = mediaUrl(data.coverPath, 'medium');
  const heroCover = mediaUrl(data.coverPath, 'original');
  const galleryPhotos = data.gallery?.photos ?? [];
  const safeVideoEmbedUrl = toSafeVideoEmbedUrl(data.videoUrl);
  const articleJsonLd = serializeJsonLd(
    buildArticleLd({
      headline: data.title,
      description: data.seoDesc ?? data.excerpt ?? undefined,
      path: `/vijesti/${encodeURIComponent(data.slug)}`,
      siteUrl: getPublicEnv().siteUrl,
      image: cover,
      datePublished: data.publishedAt,
    }),
  );

  return (
    <article className="pb-16">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: articleJsonLd }} />
      <header className="relative min-h-[50vh] overflow-hidden md:min-h-[60vh]">
        {heroCover ? <img src={heroCover} alt="" className="absolute inset-0 h-full w-full object-cover" /> : <div className="absolute inset-0 bg-[image:var(--gradient-page-hero)]" />}
        <div className="absolute inset-0 bg-gradient-to-t from-background via-background/70 to-background/20" />
        <div className="absolute inset-0 bg-gradient-to-r from-background/40 to-transparent" />
        <div className="relative mx-auto flex min-h-[50vh] max-w-4xl flex-col justify-end px-4 pb-10 pt-24 sm:px-6 md:min-h-[60vh] md:pb-14">
          <Link href="/vijesti" className="glass-premium absolute left-4 top-6 inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold uppercase tracking-wider text-text-muted transition hover:text-text sm:left-6"><ArrowLeft size={14} /> Vijesti</Link>
          <div className="space-y-4">
            {data.category?.name && <span className="inline-block rounded-full border border-primary/30 bg-primary/10 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-primary-light">{data.category.name}</span>}
            <h1 className="font-display text-3xl font-bold uppercase leading-tight tracking-tight text-text sm:text-4xl md:text-5xl">{data.title}</h1>
            {data.publishedAt && <p className="flex items-center gap-2 text-sm text-text-muted"><Clock size={14} />{formatDate(data.publishedAt, language)}</p>}
          </div>
        </div>
      </header>
      <div className="mx-auto w-full px-4 sm:px-6 max-w-4xl py-10 sm:py-12">
        {data.videoUrl && <div className="mb-10">{safeVideoEmbedUrl ? <div className="aspect-video w-full overflow-hidden rounded-xl"><iframe src={safeVideoEmbedUrl} title={data.title} className="h-full w-full border-0" loading="lazy" referrerPolicy="strict-origin-when-cross-origin" sandbox="allow-scripts allow-same-origin allow-presentation allow-popups" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowFullScreen /></div> : <p role="status" className="p-4 text-sm text-text-muted"><PublicText bs="Video nije dostupan. Provjerite YouTube link." en="Video unavailable. Please check the YouTube link." /></p>}</div>}
        <div className="glass-premium rounded-2xl p-6 sm:p-8 md:p-10">
          <SafeCmsHtml html={data.content} className="rich-content text-base leading-relaxed sm:text-lg" />
        </div>

        {galleryPhotos.length > 0 ? (
          <div className="mt-10">
            <h2 className="font-display mb-4 text-h2 font-bold"><PublicText bs="Galerija" en="Gallery" /></h2>
            <div className="grid gap-4 sm:grid-cols-2">
              {galleryPhotos.map((p) => {
                const url = mediaUrl(p.path, 'medium');
                return (
                  <figure key={p.id} className="overflow-hidden rounded-xl border border-border bg-surface">
                    {url ? (
                      <div className="relative h-48 w-full">
                        <Image src={url} alt={p.caption ?? ''} fill sizes="(max-width: 640px) 100vw, 50vw" className="object-cover" />
                      </div>
                    ) : null}
                    {p.caption ? <figcaption className="p-3 text-xs text-text-muted">{p.caption}</figcaption> : null}
                  </figure>
                );
              })}
            </div>
          </div>
        ) : null}

        {data.relatedPlayers?.length ? (
          <div className="mt-10 rounded-xl border border-border bg-surface p-6">
            <h3 className="font-display mb-3 text-sm font-bold uppercase tracking-wider"><PublicText bs="Povezani igrači" en="Related players" /></h3>
            <div className="flex flex-wrap gap-2">
              {data.relatedPlayers.map(({ player }) => (
                <Link
                  key={player.id}
                  href={`/igrac/${player.id}`}
                  className="rounded-full border border-border bg-surface-deep px-3 py-1.5 text-sm hover:border-primary/40"
                >
                  {player.firstName} {player.lastName}
                </Link>
              ))}
            </div>
          </div>
        ) : null}

        <div className="mt-10 rounded-xl border border-border bg-surface-deep p-6 text-center">
          <Link href="/vijesti" className="inline-block text-sm text-primary-light">
            ← <PublicText bs="Natrag na sve vijesti" en="Back to all news" />
          </Link>
        </div>
      </div>
    </article>
  );
}
