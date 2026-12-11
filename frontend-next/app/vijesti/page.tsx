import { publicMetadata } from '@/lib/public-metadata';
import { VijestiClient } from './VijestiClient';
import { dynamicPublicList as publicList } from '@/lib/public-data';
import { PublicText } from '../../components/public/PublicText';
import { getRequestPublicLanguage } from '../../lib/public-language-server';
import { localizeCmsValue } from '../../lib/cms-localization';

export const revalidate = 60;

export async function generateMetadata() {
  return publicMetadata(
    { bs: 'FK Gračanica — Vijesti', en: 'FK Gračanica — News' },
    { bs: 'Najnovije vijesti, izvještaji i obavještenja FK Gračanica', en: 'The latest FK Gračanica news, reports, and announcements' },
    { alternates: { canonical: '/vijesti' } },
  );
}

type NewsCategory = { id: string; name: string; slug: string };
type NewsItem = {
  id: string;
  slug: string;
  title: string;
  excerpt?: string | null;
  coverPath?: string | null;
  publishedAt?: string | null;
  categoryId?: string | null;
};

async function getCategories(): Promise<NewsCategory[]> {
  return publicList<NewsCategory>('/news-categories', '/news-categories');
}

async function getPublishedNews(): Promise<NewsItem[]> {
  return publicList<NewsItem>('/news/published', '/news/published');
}

export default async function VijestiPage() {
  const [categoriesData, newsData, language] = await Promise.all([getCategories(), getPublishedNews(), getRequestPublicLanguage()]);
  const categories = localizeCmsValue(categoriesData, language) as NewsCategory[];
  const news = localizeCmsValue(newsData, language) as NewsItem[];

  return (
    <div className="pb-16">
      <header className="border-b border-[var(--border-subtle)] bg-[image:var(--gradient-page-hero)]"><div className="mx-auto max-w-6xl px-4 text-center sm:px-6 py-12 sm:py-16 md:py-20"><p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent sm:text-sm"><PublicText bs="Mediji" en="Media" /></p><h1 className="font-display mt-2 text-3xl font-bold tracking-tight text-text sm:mt-3 sm:text-4xl md:text-5xl"><PublicText bs="Vijesti" en="News" /></h1><p className="mx-auto mt-3 max-w-2xl text-base text-text-muted sm:mt-4 sm:text-lg"><PublicText bs="Najnovije vijesti iz kluba i sa terena." en="Latest news from the club and the pitch." /></p></div></header>
      <div className="mx-auto w-full max-w-6xl px-4 sm:px-6 py-10 sm:py-12"><VijestiClient initialNews={news} categories={categories} /></div>
    </div>
  );
}
