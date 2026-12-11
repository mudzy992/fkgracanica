'use client';

import { useEffect, useState } from 'react';
import { localizeCmsValue } from '../../lib/cms-localization';
import { NewsCategoryFilter } from '../../components/news/NewsCategoryFilter';
import { PublicText } from '../../components/public/PublicText';
import { usePublicLanguage } from '../../components/public/PublicLanguageProvider';
import {
  NewsCompactCard,
  NewsFeaturedCard,
  NewsGridCard,
  type NewsItem,
} from '../../components/news/NewsCards';

type Category = { id: string; name: string; slug: string };

export function VijestiClient({
  initialNews,
  categories,
}: {
  initialNews: (NewsItem & { categoryId?: string | null })[];
  categories: Category[];
}) {
  const [activeId, setActiveId] = useState<string | undefined>(undefined);
  const { language } = usePublicLanguage();

  const [items, setItems] = useState(initialNews);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    if (!activeId) { setItems(initialNews); setLoading(false); setError(false); return; }
    const controller = new AbortController();
    setLoading(true); setError(false);
    fetch(`/api/backend/news/published?categoryId=${encodeURIComponent(activeId)}`, { signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) throw new Error('News request failed');
        let value: unknown = await response.json();
        while (value && typeof value === 'object' && !Array.isArray(value)) {
          const object = value as Record<string, unknown>;
          const next = object.data ?? object.items ?? object.results;
          if (next === undefined || next === value) throw new Error('Invalid news response');
          value = next;
        }
        if (!Array.isArray(value)) throw new Error('Invalid news response');
        setItems(localizeCmsValue(value, language) as typeof initialNews);
      })
      .catch(() => { if (!controller.signal.aborted) setError(true); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [activeId, attempt, initialNews, language]);

  const filtered = Boolean(activeId);

  return (
    <>
      <NewsCategoryFilter
        categories={categories}
        activeId={activeId}
        onChange={setActiveId}
      />
      {error ? (
        <div role="alert" className="flex flex-col items-center gap-4 py-16 text-center"><p className="max-w-md text-text-muted"><PublicText bs="Podatke nije moguće učitati. Provjerite vezu i pokušajte ponovo." en="We could not load the data. Check your connection and try again." /></p><button type="button" onClick={() => setAttempt((n) => n + 1)} className="rounded-md border border-border px-3 py-2 text-sm"><PublicText bs="Pokušaj ponovo" en="Try again" /></button></div>
      ) : loading ? (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">{Array.from({ length: 6 }, (_, i) => <div key={i} className="space-y-3 rounded-xl border border-[var(--border-subtle)] p-4"><div className="animate-pulse rounded-md bg-slate-200/80 h-40 w-full" /><div className="animate-pulse rounded-md bg-slate-200/80 h-4 w-3/4" /><div className="animate-pulse rounded-md bg-slate-200/80 h-4 w-1/2" /></div>)}</div>
      ) : items.length === 0 ? (
        <p className="py-16 text-center text-text-muted"><PublicText bs="Nema objavljenih vijesti." en="No published news." /></p>
      ) : filtered ? (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => (
            <NewsGridCard key={item.id} item={item} language={language} />
          ))}
        </div>
      ) : (
        <>
          <div className="mb-8 grid gap-6 lg:grid-cols-2">
            {items[0] ? <NewsFeaturedCard item={items[0]} language={language} /> : null}
            {items.slice(1, 3).map((item) => (
              <NewsCompactCard key={item.id} item={item} language={language} />
            ))}
          </div>
          {items.length > 3 ? (
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {items.slice(3).map((item) => (
                <NewsGridCard key={item.id} item={item} language={language} />
              ))}
            </div>
          ) : null}
        </>
      )}
    </>
  );
}
