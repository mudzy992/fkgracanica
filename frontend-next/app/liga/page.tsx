import { publicMetadata } from '@/lib/public-metadata';
import Link from 'next/link';
import { getApiUrl } from '../../lib/media';
import { PublicText } from '../../components/public/PublicText';
import { getRequestPublicLanguage } from '../../lib/public-language-server';
import { localizeCmsValue } from '../../lib/cms-localization';

export const revalidate = 60;

export async function generateMetadata() {
  return publicMetadata({ bs: 'FK Gračanica — Liga', en: 'FK Gračanica — League' }, { bs: 'Tabela i rezultati lige', en: 'League standings and results' });
}

type StandingRow = { clubId: string; clubName: string; points: number; played: number; won: number; drawn: number; lost: number; goalsFor: number; goalsAgainst: number };
type Season = { id: string; name: string };

async function getSeasons(): Promise<Season[]> {
  try {
    const res = await fetch(`${getApiUrl()}/seasons`, { next: { revalidate: 60 } });
    if (!res.ok) return [];
    const d = await res.json();
    if (Array.isArray(d)) return d;
    if (d && typeof d === 'object' && 'data' in d && Array.isArray((d as { data: unknown }).data)) return (d as { data: Season[] }).data;
    return [];
  } catch { return []; }
}

async function getStandings(seasonId: string): Promise<StandingRow[]> {
  if (!seasonId) return [];
  try {
    const res = await fetch(`${getApiUrl()}/standings?seasonId=${seasonId}`, { next: { revalidate: 60 } });
    if (!res.ok) return [];
    const d = await res.json();
    if (Array.isArray(d)) return d;
    if (d && typeof d === 'object' && 'data' in d && Array.isArray((d as { data: unknown }).data)) return (d as { data: StandingRow[] }).data;
    return [];
  } catch { return []; }
}

export default async function LigaPage() {
  const [seasonsData, language] = await Promise.all([getSeasons(), getRequestPublicLanguage()]);
  const seasons = localizeCmsValue(seasonsData, language) as Season[];
  const season = seasons[0];
  const standings = season ? localizeCmsValue(await getStandings(season.id), language) as StandingRow[] : [];

  return (
    <main className="min-h-screen bg-background pb-16 text-text">
      <div className="border-b border-border bg-surface">
        <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
          <h1 className="font-display text-display font-bold tracking-tight"><PublicText bs="Liga" en="League" /></h1>
          <p className="mt-2 text-text-muted">{season?.name ?? <PublicText bs="Tabela i rezultati." en="Standings and results." />}</p>
        </div>
      </div>

      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        {!standings.length ? (
          <div className="rounded-xl border border-border bg-surface p-12 text-center text-text-muted">
            <PublicText bs="Tabela trenutno nije dostupna." en="The standings are temporarily unavailable." />
          </div>
        ) : (
          <div className="overflow-hidden rounded-2xl border border-border bg-surface">
            <table className="w-full text-sm">
              <thead className="bg-surface-deep text-xs uppercase text-text-muted">
                <tr>
                  <th className="p-3 text-left">#</th>
                  <th className="p-3 text-left"><PublicText bs="Klub" en="Club" /></th>
                  <th className="p-3 text-center"><PublicText bs="UT" en="MP" /></th>
                  <th className="p-3 text-center"><PublicText bs="BOD" en="PTS" /></th>
                </tr>
              </thead>
              <tbody>
                {standings.map((r, i) => (
                  <tr key={r.clubId} className="border-t border-border">
                    <td className="p-3">{i + 1}</td>
                    <td className="p-3 font-semibold">{r.clubName}</td>
                    <td className="p-3 text-center">{r.played}</td>
                    <td className="p-3 text-center font-bold text-primary-light">{r.points}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <div className="mt-6 flex gap-4 text-xs">
          <Link href="/tim" className="text-text-muted">
            <PublicText bs="Prvi tim" en="First team" /> →
          </Link>
        </div>
      </div>
    </main>
  );
}
