import { publicMetadata } from '@/lib/public-metadata';
import { VijestiClient } from './VijestiClient';
import { getApiUrl } from '../../lib/media';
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

async function fetchJson<T>(url: string): Promise<T | null> {
  try {
    const res = await fetch(url, { next: { revalidate: 60 } });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

async function getCategories(): Promise<NewsCategory[]> {
  const data = await fetchJson<NewsCategory[] | { data: NewsCategory[] }>(
    `${getApiUrl()}/news-categories`,
  );
  if (!data) return [];
  if (Array.isArray(data)) return data;
  if (typeof data === 'object' && data && 'data' in data) {
    const d = (data as { data: unknown }).data;
    if (Array.isArray(d)) return d as NewsCategory[];
    if (d && typeof d === 'object' && 'items' in (d as Record<string, unknown>)) {
      const items = (d as { items: unknown }).items;
      if (Array.isArray(items)) return items as NewsCategory[];
    }
  }
  return [];
}

async function getPublishedNews(): Promise<NewsItem[]> {
  const data = await fetchJson<NewsItem[] | { data: NewsItem[] }>(
    `${getApiUrl()}/news/published`,
  );
  if (!data) return [];
  if (Array.isArray(data)) return data;
  if (data && typeof data === 'object' && 'data' in data) {
    const inner = (data as { data: unknown }).data;
    if (Array.isArray(inner)) return inner as NewsItem[];
  }
  return [];
}

export default async function VijestiPage() {
  const [categoriesData, newsData, language] = await Promise.all([getCategories(), getPublishedNews(), getRequestPublicLanguage()]);
  const categories = localizeCmsValue(categoriesData, language) as NewsCategory[];
  const news = localizeCmsValue(newsData, language) as NewsItem[];

  // Fallback kad API nije dostupan (build bez backend-a)
  if (categories.length === 0 && news.length === 0) {
    return (
      <main className="min-h-screen bg-background text-text">
        <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
          <header className="mb-8 rounded-2xl border border-border bg-surface p-8 shadow-sm">
            <h1 className="font-display text-display font-bold tracking-tight"><PublicText bs="Vijesti" en="News" /></h1>
            <p className="mt-3 max-w-3xl text-body text-text-muted">
              <PublicText bs="Najnovije vijesti FK Gračanica." en="The latest news from FK Gračanica." />
            </p>
          </header>
          <div className="rounded-xl border border-border bg-surface p-12 text-center text-text-muted">
            <PublicText bs="Vijesti trenutno nisu dostupne. Pokušaj ponovo kasnije." en="News are temporarily unavailable. Please try again later." />
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-background text-text">
      <div className="pb-16">
        <div className="border-b border-border bg-surface">
          <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-12">
            <h1 className="font-display text-display font-bold tracking-tight"><PublicText bs="Vijesti" en="News" /></h1>
            <p className="mt-3 max-w-3xl text-text-muted">
              <PublicText bs="Najnovije vijesti, izvještaji i obavještenja kluba." en="The latest club news, reports and announcements." />
            </p>
          </div>
        </div>

        <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-12">
          <VijestiClient initialNews={news} categories={categories} />
        </div>
      </div>
    </main>
  );
}
