import type { Metadata } from 'next';
import Link from 'next/link';
import { getApiUrl, mediaUrl } from '../../../lib/media';
import { PublicText } from '../../../components/public/PublicText';
import { getRequestPublicLanguage } from '../../../lib/public-language-server';
import { localizeCmsValue } from '../../../lib/cms-localization';

export const revalidate = 60;
export const dynamicParams = true;

type Player = { id: string; firstName: string; lastName: string; number?: number | null; position?: string | null; photoPath?: string | null; bio?: string | null };

async function getPlayer(id: string): Promise<Player | null> {
  for (const url of [
    `${getApiUrl()}/players/${encodeURIComponent(id)}`,
    `${getApiUrl()}/clubs/players/${encodeURIComponent(id)}`,
  ]) {
    try {
      const res = await fetch(url, { next: { revalidate: 60 } });
      if (res.ok) return localizeCmsValue(await res.json(), await getRequestPublicLanguage()) as Player;
    } catch { /* Upstream/storage failure uses the explicit fallback. */ }
  }
  return null;
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const p = await getPlayer(id);
  if (!p) return { title: (await getRequestPublicLanguage()) === 'en' ? 'Player — FK Gračanica' : 'Igrač — FK Gračanica' };
  return { title: `${p.firstName} ${p.lastName} — FK Gračanica`, description: p.bio ?? undefined };
}

export default async function IgracPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const data = await getPlayer(id);

  if (!data) {
    return (
      <main className="min-h-screen bg-background p-12 text-center text-text">
        <h1 className="font-display text-h1 font-bold"><PublicText bs="Igrač nije pronađen" en="Player not found" /></h1>
        <p className="mt-4 text-text-muted"><PublicText bs="Traženi igrač nije dostupan." en="The requested player is not available." /></p>
        <Link href="/tim" className="mt-6 inline-block text-primary-light">
          ← <PublicText bs="Nazad na tim" en="Back to team" />
        </Link>
      </main>
    );
  }

  const photo = data.photoPath ? mediaUrl(data.photoPath, 'medium') : undefined;

  return (
    <main className="min-h-screen bg-background pb-16 text-text">
      <div className="relative overflow-hidden border-b border-border bg-surface-deep">
        <div className="absolute inset-0 bg-gradient-to-t from-background to-transparent" />
        <div className="relative mx-auto max-w-3xl px-4 py-12 sm:px-6">
          <Link href="/tim" className="mb-4 inline-block text-xs text-white/60">
            ← <PublicText bs="Tim" en="Team" />
          </Link>
          <div className="flex gap-6">
            {photo ? (
                  <img src={photo} alt="" className="h-32 w-32 rounded-2xl object-cover" />
            ) : (
              <div className="flex h-32 w-32 items-center justify-center rounded-2xl bg-primary/20 text-2xl text-primary-light">
                {data.firstName[0]}
                {data.lastName[0]}
              </div>
            )}
            <div>
              <h1 className="font-display text-display font-bold text-white">
                {data.firstName} {data.lastName}
              </h1>
              {data.number ? <p className="text-white/60">#{data.number} · {data.position ?? '—'}</p> : null}
              {data.bio ? <p className="mt-4 text-white/80">{data.bio}</p> : null}
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
