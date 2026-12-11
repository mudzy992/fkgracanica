import Image from 'next/image';
import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowLeft, Clock, ChevronRight } from 'lucide-react';
import { notFound } from 'next/navigation';
import { getPublicEnv } from '@/lib/env';
import { buildArticleLd, serializeJsonLd } from '@/lib/seo-json-ld';
import { mediaUrl } from '../../../lib/media';
import { formatSarajevoDate } from '../../../lib/public-date';
import { getNewsBySlug } from '../../../lib/news';
import { SafeCmsHtml } from '../../../lib/safe-cms-html';
import { toSafeVideoEmbedUrl } from '../../../lib/security';
import { PublicText } from '../../../components/public/PublicText';
import { getRequestPublicLanguage } from '../../../lib/public-language-server';
import { localizeCmsValue } from '../../../lib/cms-localization';
import { NewsCommentsSection } from '../../../components/news/NewsCommentsSection';
import { NewsSectionTitle } from '../../../components/news/NewsSectionTitle';
import { NewsGalleryPhotos } from '../../../components/news/NewsGalleryPhotos';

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
  const data = await getLocalizedNews(slug);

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
        {heroCover ? <Image src={heroCover} alt="" fill priority sizes="100vw" className="object-cover" /> : <div className="absolute inset-0 bg-[image:var(--gradient-page-hero)]" />}
        <div className="absolute inset-0 bg-gradient-to-t from-background via-background/70 to-background/20" />
        <div className="absolute inset-0 bg-gradient-to-r from-background/40 to-transparent" />
        <div className="relative mx-auto flex min-h-[50vh] max-w-4xl flex-col justify-end px-4 pb-10 pt-24 sm:px-6 md:min-h-[60vh] md:pb-14">
          <Link href="/vijesti" className="glass-premium absolute left-4 top-6 inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold uppercase tracking-wider text-text-muted transition hover:text-text sm:left-6"><ArrowLeft size={14} /> Vijesti</Link>
          <div className="space-y-4">
            {data.category?.name && <span className="inline-block rounded-full border border-primary/30 bg-primary/10 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-primary-light">{data.category.name}</span>}
            <h1 className="font-display text-3xl font-bold uppercase leading-tight tracking-tight text-text sm:text-4xl md:text-5xl">{data.title}</h1>
            {data.publishedAt && <p className="flex items-center gap-2 text-sm text-text-muted"><Clock size={14} />{formatSarajevoDate(data.publishedAt)}</p>}
          </div>
        </div>
      </header>
      <div className="mx-auto w-full px-4 sm:px-6 max-w-4xl py-10 sm:py-12">
        {data.videoUrl && <div className="mb-10">{safeVideoEmbedUrl ? <div className="aspect-video w-full overflow-hidden rounded-xl"><iframe src={safeVideoEmbedUrl} title={data.title} className="h-full w-full border-0" loading="lazy" referrerPolicy="strict-origin-when-cross-origin" sandbox="allow-scripts allow-same-origin allow-presentation allow-popups" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowFullScreen /></div> : <p role="status" className="p-4 text-sm text-text-muted"><PublicText bs="Video nije dostupan. Provjerite YouTube link." en="Video unavailable. Please check the YouTube link." /></p>}</div>}
        <div className="glass-premium rounded-2xl p-6 sm:p-8 md:p-10">
          <SafeCmsHtml html={data.content} className="rich-content text-base leading-relaxed sm:text-lg" />
        </div>

        <NewsGalleryPhotos embedded={galleryPhotos} galleryId={data.galleryId} />
        {Boolean(data.relatedMatches?.length) && <section className="mt-12"><NewsSectionTitle>Povezane utakmice</NewsSectionTitle><div className="space-y-3">{data.relatedMatches?.map(({ match }) => match && <Link key={match.id} href={`/utakmice/${match.id}`} className="group block"><div className="glass-premium card-lift flex items-center justify-between rounded-xl px-5 py-4"><div className="min-w-0 flex-1 text-sm font-medium text-text"><span className="truncate">{match.homeClub?.name}</span><span className="mx-2 font-display text-lg font-bold text-primary-light">{match.homeScore}:{match.awayScore}</span><span className="truncate">{match.awayClub?.name}</span></div><ChevronRight size={18} className="shrink-0 text-text-muted transition group-hover:text-primary-light" /></div></Link>)}</div></section>}
        {Boolean(data.relatedPlayers?.length) && <section className="mt-12"><NewsSectionTitle>Povezani igrači</NewsSectionTitle><div className="grid gap-4 sm:grid-cols-2">{data.relatedPlayers?.map(({ player }) => player && <Link key={player.id} href={`/igrac/${player.id}`} className="flex items-center gap-3 rounded-xl border border-[var(--border-subtle)] bg-background p-3 shadow-sm transition hover:border-primary/30 hover:shadow-md">{player.photoPath ? <img loading="lazy" decoding="async" src={mediaUrl(player.photoPath, 'thumb')} alt="" className="h-14 w-14 rounded-full object-cover" /> : <div className="flex h-14 w-14 items-center justify-center rounded-full bg-primary/10 text-lg font-bold text-primary">{player.number ?? '?'}</div>}<div className="min-w-0"><p className="font-semibold text-text">{player.firstName} {player.lastName}</p><p className="text-sm text-text-muted">{player.number != null ? `#${player.number}` : ''}{player.number != null && player.position ? ' · ' : ''}{player.position ? ({ GK: 'Golman', DEF: 'Odbrana', MID: 'Vezni', FWD: 'Napadač' } as Record<string, string>)[player.position] ?? player.position : ''}</p></div></Link>)}</div></section>}

        <NewsCommentsSection newsId={data.id} />
      </div>
    </article>
  );
}
