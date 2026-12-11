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
      <div className="border-b border-border bg-surface">
        <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
          <h1 className="font-display text-display font-bold"><PublicText bs="Pretraga" en="Search" /></h1>
          <p className="mt-2 text-text-muted"><PublicText bs="Pretraži vijesti, igrače i utakmice." en="Search news, players, and matches." /></p>
          <form action="/pretraga" method="GET" className="mt-6 flex gap-2">
            <PublicSearchInput
              name="q"
              defaultValue={query}
              className="flex-1 rounded-lg border border-border bg-surface-deep px-4 py-3 text-sm"
            />
            <button type="submit" className="rounded-lg bg-primary px-6 py-3 text-sm font-semibold text-white">
              <PublicText bs="Traži" en="Search" />
            </button>
          </form>
        </div>
      </div>

      <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
        {!query ? (
          <p className="py-12 text-center text-text-muted"><PublicText bs="Unesi pojam za pretragu (najmanje 2 znaka)." en="Enter a search term (at least 2 characters)." /></p>
        ) : !query || query.length < 2 ? (
          <p className="py-12 text-center text-text-muted"><PublicText bs="Unesi najmanje 2 znaka." en="Enter at least 2 characters." /></p>
        ) : !data ? (
          <p className="py-12 text-center text-text-muted"><PublicText bs="Pretraga trenutno nije dostupna. Pokušaj ponovo kasnije." en="Search is temporarily unavailable. Please try again later." /></p>
        ) : !hasResults ? (
          <p className="py-12 text-center text-text-muted"><PublicText bs={`Nema rezultata za "${query}".`} en={`No results for "${query}".`} /></p>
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
