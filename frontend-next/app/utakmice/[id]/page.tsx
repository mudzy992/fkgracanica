import type { Metadata } from 'next';
import Link from 'next/link';
import { getApiUrl } from '../../../lib/media';
import { formatDate } from '../../../lib/utils';
import { PublicText } from '../../../components/public/PublicText';

export const revalidate = 60;
export const dynamicParams = true;

type Match = {
  id: string;
  homeClub?: { name: string };
  awayClub?: { name: string };
  homeScore: number;
  awayScore: number;
  status: string;
  scheduledAt: string;
  venue?: string | null;
};

async function getMatch(id: string): Promise<Match | null> {
  try {
    const res = await fetch(`${getApiUrl()}/matches/${encodeURIComponent(id)}`, { next: { revalidate: 60 } });
    if (res.ok) return (await res.json()) as Match;
  } catch { /* Upstream/storage failure uses the explicit fallback. */ }
  try {
    const res = await fetch(`${getApiUrl()}/matches/slug/${encodeURIComponent(id)}`, { next: { revalidate: 60 } });
    if (res.ok) return (await res.json()) as Match;
  } catch { /* Upstream/storage failure uses the explicit fallback. */ }
  return null;
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const m = await getMatch(id);
  if (!m) return { title: 'Utakmica — FK Gračanica' };
  const title = `${m.homeClub?.name ?? 'Domaćin'} ${m.homeScore}:${m.awayScore} ${m.awayClub?.name ?? 'Gost'}`;
  return { title, description: `${m.status} · ${formatDate(m.scheduledAt)}` };
}

export default async function MatchPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const data = await getMatch(id);

  if (!data) {
    return (
      <main className="min-h-screen bg-background p-12 text-center text-text">
        <h1 className="font-display text-h1 font-bold"><PublicText bs="Utakmica nije pronađena" en="Match not found" /></h1>
        <p className="mt-4 text-text-muted"><PublicText bs="Tražena utakmica nije dostupna." en="The requested match is not available." /></p>
        <Link href="/liga" className="mt-6 inline-block text-primary-light">
          ← <PublicText bs="Nazad na ligu" en="Back to league" />
        </Link>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-background pb-16 text-text">
      <div className="border-b border-border bg-surface">
        <div className="mx-auto max-w-3xl px-4 py-10 text-center sm:px-6">
          <div className="mt-4 flex items-center justify-center gap-4 font-display text-3xl font-bold">
            <span>{data.homeClub?.name ?? <PublicText bs="Domaćin" en="Home" />}</span>
            <span className="rounded-full bg-primary px-4 py-1 text-white">
              {data.homeScore} : {data.awayScore}
            </span>
            <span>{data.awayClub?.name ?? <PublicText bs="Gost" en="Away" />}</span>
          </div>
          <p className="mt-3 text-sm text-text-muted">
            {formatDate(data.scheduledAt)} {data.venue ? `· ${data.venue}` : ''}
          </p>
        </div>
      </div>
      <div className="mx-auto max-w-3xl px-4 py-10 text-center sm:px-6">
        <p className="rounded-xl border border-border bg-surface-deep p-6 text-sm text-text-muted">
          <PublicText bs="Centar utakmice: prijenos uživo, komentari, statistika i izvještaj." en="Match centre: live stream, commentary, statistics and report." />
        </p>
        <Link href="/liga" className="mt-4 inline-block text-sm text-primary-light">
          ← <PublicText bs="Tabela" en="Standings" />
        </Link>
      </div>
    </main>
  );
}
