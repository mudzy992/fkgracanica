import { publicMetadata } from '@/lib/public-metadata';
import Link from 'next/link';
import { dynamicPublicData as publicData } from '@/lib/public-data';
import { PublicText } from '../../components/public/PublicText';
import { PublicSearchInput } from '../../components/public/PublicSearchInput';
import { getRequestPublicLanguage } from '../../lib/public-language-server';
import { localizeCmsValue } from '../../lib/cms-localization';

export const revalidate = 60;

export async function generateMetadata() {
  return publicMetadata(
    { bs: 'FK Gračanica — Pretraga', en: 'FK Gračanica — Search' },
    { bs: 'Pretraži vijesti, igrače i utakmice', en: 'Search news, players, and matches' },
    { alternates: { canonical: '/pretraga' }, robots: { index: false, follow: true } },
  );
}

type SearchResults = { news: { id: string; slug: string; title: string }[]; players: { id: string; firstName: string; lastName: string }[]; matches: { id: string }[] };

async function search(q: string): Promise<SearchResults | null> {
  if (!q || q.length < 2) return null;
  const [payload, language] = await Promise.all([
    publicData(`/search?q=${encodeURIComponent(q)}`, '/search', (v): v is SearchResults => !!v && typeof v === 'object' && 'news' in v && Array.isArray(v.news) && 'players' in v && Array.isArray(v.players) && 'matches' in v && Array.isArray(v.matches)),
    getRequestPublicLanguage(),
  ]);
  return localizeCmsValue(payload, language) as SearchResults;
}

export default async function PretragaPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { q } = await searchParams;
  const query = q?.trim() ?? '';
  const data = query ? await search(query) : null;

  const hasResults = data && (data.news.length > 0 || data.players.length > 0 || data.matches.length > 0);

  return (
    <div className="min-h-screen bg-background pb-16 text-text">
      <header className="border-b border-[var(--border-subtle)] bg-[image:var(--gradient-page-hero)]"><div className="mx-auto max-w-6xl px-4 py-12 text-center sm:px-6 sm:py-16 md:py-20"><p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent sm:text-sm">Portal</p><h1 className="font-display mt-2 text-3xl font-bold tracking-tight text-text sm:mt-3 sm:text-4xl md:text-5xl"><PublicText bs="Pretraga" en="Search" /></h1><p className="mx-auto mt-3 max-w-2xl text-base text-text-muted sm:mt-4 sm:text-lg"><PublicText bs="Pronađite vijesti, igrače, klubove i utakmice." en="Find news, players, clubs and matches." /></p></div></header>
      <div className="mx-auto w-full max-w-4xl px-4 py-10 sm:px-6 sm:py-12">
        <div className="glass-card mb-8 rounded-2xl border border-[var(--border-subtle)] p-4 shadow-sm"><form action="/pretraga" method="GET"><PublicSearchInput key={query} name="q" defaultValue={query} className="flex h-10 w-full rounded-lg border border-[var(--border-subtle)] bg-background px-3 py-2 text-[16px] text-text placeholder:text-text-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:cursor-not-allowed disabled:opacity-50 md:text-sm" /></form></div>
        {query.length < 2 ? (
          <p className="py-16 text-center text-text-muted"><PublicText bs="Unesite najmanje 2 karaktera." en="Enter at least 2 characters." /></p>
        ) : !data ? (
          <p className="py-12 text-center text-text-muted"><PublicText bs="Pretraga trenutno nije dostupna. Pokušaj ponovo kasnije." en="Search is temporarily unavailable. Please try again later." /></p>
        ) : !hasResults ? (
          <p className="py-16 text-center text-text-muted"><PublicText bs="Nema rezultata." en="No results." /></p>
        ) : (
          <div className="space-y-8">
            {data.news.length ? (
              <section>
                <h3 className="font-display mb-3 font-bold"><PublicText bs={`Vijesti (${data.news.length})`} en={`News (${data.news.length})`} /></h3>
                <div className="space-y-2">
                  {data.news.map((n) => (
                    <Link key={n.id} href={`/vijesti/${n.slug}`} className="block rounded-xl border border-border bg-surface p-4 hover:border-primary/30">
                      {n.title}
                    </Link>
                  ))}
                </div>
              </section>
            ) : null}
            {data.players.length ? (
              <section>
                <h3 className="font-display mb-3 font-bold"><PublicText bs={`Igrači (${data.players.length})`} en={`Players (${data.players.length})`} /></h3>
                <div className="space-y-2">
                  {data.players.map((p) => (
                    <Link key={p.id} href={`/igrac/${p.id}`} className="block rounded-xl border border-border bg-surface p-4 hover:border-primary/30">
                      {p.firstName} {p.lastName}
                    </Link>
                  ))}
                </div>
              </section>
            ) : null}
          </div>
        )}
      </div>
    </div>
  );
}
