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

const facets = ['news', 'players', 'clubs', 'matches', 'galleries', 'trophies', 'timeline', 'hallOfFame'] as const;
type Facet = (typeof facets)[number];
type SearchItem = { id: string; slug?: string; title?: string; name?: string; firstName?: string; lastName?: string; year?: number; role?: string | null; homeClub?: { name?: string }; awayClub?: { name?: string } };
type SearchResults = Partial<Record<Facet, SearchItem[]>> & { facets?: Partial<Record<Facet, number>>; meta?: { totalPages: number } };
const labels: Record<Facet, string> = { news: 'Vijesti', players: 'Igrači', clubs: 'Klubovi', matches: 'Utakmice', galleries: 'Galerije', trophies: 'Trofeji', timeline: 'Timeline', hallOfFame: 'Kuća slavnih' };
const controls = 'inline-flex h-8 items-center justify-center rounded-lg px-3 text-[14px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-background xl:h-7 xl:px-2.5 xl:text-[13px]';
function searchHref(query: string, type?: Facet, page = 1) {
  const params = new URLSearchParams();
  if (query) params.set('q', query);
  if (type) params.set('type', type);
  if (page > 1) params.set('page', String(page));
  return `/pretraga?${params.toString()}`;
}
async function search(q: string, type: Facet | undefined, page: number): Promise<SearchResults | null> {
  if (q.trim().length < 2) return null;
  const params = new URLSearchParams({ q, page: String(page) });
  if (type) params.set('type', type);
  const [payload, language] = await Promise.all([
    publicData(`/search?${params}`, '/search', (v): v is SearchResults => !!v && typeof v === 'object' && !Array.isArray(v) && facets.every(f => !(f in v) || Array.isArray((v as Record<string, unknown>)[f]))),
    getRequestPublicLanguage(),
  ]);
  return localizeCmsValue(payload, language) as SearchResults;
}
export default async function PretragaPage({ searchParams }: { searchParams: Promise<{ q?: string; type?: string; page?: string }> }) {
  const params = await searchParams;
  const query = typeof params.q === 'string' ? params.q : '';
  const type = facets.find(f => f === params.type);
  const pageNumber = Number.parseInt(params.page ?? '1', 10);
  const page = Number.isFinite(pageNumber) && pageNumber > 0 ? pageNumber : 1;
  const data = await search(query, type, page);
  const hasResults = !!data && facets.some(f => (data[f]?.length ?? 0) > 0);

  return (
    <div className="min-h-screen bg-background pb-16 text-text">
      <header className="border-b border-[var(--border-subtle)] bg-[image:var(--gradient-page-hero)]"><div className="mx-auto max-w-6xl px-4 py-12 text-center sm:px-6 sm:py-16 md:py-20"><p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent sm:text-sm">Portal</p><h1 className="font-display mt-2 text-3xl font-bold tracking-tight text-text sm:mt-3 sm:text-4xl md:text-5xl"><PublicText bs="Pretraga" en="Search" /></h1><p className="mx-auto mt-3 max-w-2xl text-base text-text-muted sm:mt-4 sm:text-lg"><PublicText bs="Pronađite vijesti, igrače, klubove i utakmice." en="Find news, players, clubs and matches." /></p></div></header>
      <div className="mx-auto w-full max-w-4xl px-4 py-10 sm:px-6 sm:py-12">
        <div className="glass-card mb-8 rounded-2xl border border-[var(--border-subtle)] p-4 shadow-sm"><form action="/pretraga" method="GET"><PublicSearchInput key={query} name="q" defaultValue={query} className="flex h-10 w-full rounded-lg border border-[var(--border-subtle)] bg-background px-3 py-2 text-[16px] text-text placeholder:text-text-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:cursor-not-allowed disabled:opacity-50 md:text-sm" /></form></div>
        {query.length < 2 ? (
          <p className="py-16 text-center text-text-muted"><PublicText bs="Unesite najmanje 2 karaktera." en="Enter at least 2 characters." /></p>
        ) : !data ? (
          <p className="py-12 text-center text-text-muted"><PublicText bs="Pretraga trenutno nije dostupna. Pokušaj ponovo kasnije." en="Search is temporarily unavailable. Please try again later." /></p>
        ) : <>
          {data.facets && <div className="mb-6 flex flex-wrap gap-2"><Link className={`${controls} ${!type ? 'bg-primary text-white' : 'border border-[var(--border-subtle)] bg-background text-text'}`} href={searchHref(query)}><PublicText bs="Sve" en="All" /></Link>{facets.map(facet => (data.facets?.[facet] ?? 0) > 0 && <Link key={facet} className={`${controls} ${type === facet ? 'bg-primary text-white' : 'border border-[var(--border-subtle)] bg-background text-text'}`} href={searchHref(query, facet)}>{labels[facet]} ({data.facets?.[facet]})</Link>)}</div>}
          {hasResults ? <div className="space-y-6">{facets.filter(f => type ? f === type : (data[f]?.length ?? 0) > 0).map(facet => <section key={facet}>{!type && <h2 className="mb-3 font-semibold">{labels[facet]}</h2>}<div className="space-y-2">{(data[facet] ?? []).map(item => {
            const href = facet === 'news' ? `/vijesti/${encodeURIComponent(item.slug ?? '')}` : facet === 'players' ? `/igrac/${encodeURIComponent(item.id)}` : facet === 'clubs' ? (item.slug ? `/klub/${encodeURIComponent(item.slug)}` : null) : facet === 'matches' ? `/utakmice/${encodeURIComponent(item.id)}` : facet === 'galleries' ? `/galerija/${encodeURIComponent(item.slug ?? '')}` : facet === 'timeline' ? `/o-klubu#${encodeURIComponent(item.id)}` : facet === 'hallOfFame' ? '/hall-of-fame' : null;
            const text = facet === 'players' ? `${item.firstName ?? ''} ${item.lastName ?? ''}` : facet === 'matches' ? `${item.homeClub?.name ?? ''} vs ${item.awayClub?.name ?? ''}` : facet === 'trophies' ? `${item.name ?? ''} (${item.year ?? ''})` : facet === 'hallOfFame' ? `${item.name ?? ''}${item.role ? ` — ${item.role}` : ''}` : item.title ?? item.name ?? '';
            const card = <div className="rounded-xl border border-[var(--border-subtle)] bg-background shadow-sm hover:shadow-sm"><div className="p-4">{text}</div></div>;
            return <div key={item.id}>{href ? <Link href={href}>{card}</Link> : card}</div>;
          })}</div></section>)}</div> : <p className="py-16 text-center text-text-muted"><PublicText bs="Nema rezultata." en="No results." /></p>}
          {type && data.meta && data.meta.totalPages > 1 && <div className="mt-6 flex justify-center gap-2">{page > 1 ? <Link className={`${controls} border border-[var(--border-subtle)] bg-background text-text`} href={searchHref(query, type, page - 1)}><PublicText bs="Prethodna" en="Previous" /></Link> : <button disabled className={`${controls} border border-[var(--border-subtle)] opacity-50`}><PublicText bs="Prethodna" en="Previous" /></button>}<span className="self-center text-sm text-text-muted">{page} / {data.meta.totalPages}</span>{page < data.meta.totalPages ? <Link className={`${controls} border border-[var(--border-subtle)] bg-background text-text`} href={searchHref(query, type, page + 1)}><PublicText bs="Sljedeća" en="Next" /></Link> : <button disabled className={`${controls} border border-[var(--border-subtle)] opacity-50`}><PublicText bs="Sljedeća" en="Next" /></button>}</div>}
        </>}
      </div>
    </div>
  );
}
