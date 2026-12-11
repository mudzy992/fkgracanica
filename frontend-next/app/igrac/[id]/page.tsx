import { dynamicPublicOptionalData as publicOptionalData } from '@/lib/public-data';
import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { mediaUrl } from '../../../lib/media';
import { PublicText } from '../../../components/public/PublicText';
import { getRequestPublicLanguage } from '../../../lib/public-language-server';
import { localizeCmsValue } from '../../../lib/cms-localization';

export const revalidate = 60;
export const dynamicParams = true;

type Player = { id: string; firstName: string; lastName: string; number?: number | null; position?: string | null; photoPath?: string | null; bio?: string | null };

async function getPlayer(id: string): Promise<Player | null> {
  for (const [path, endpoint] of [
    [`/players/${encodeURIComponent(id)}`, '/players/:id'],
    [`/clubs/players/${encodeURIComponent(id)}`, '/clubs/players/:id'],
  ]) {
    const player = await publicOptionalData(path, endpoint, (v): v is Player => !!v && typeof v === 'object' && 'id' in v && typeof v.id === 'string' && 'firstName' in v && typeof v.firstName === 'string' && 'lastName' in v && typeof v.lastName === 'string', { allowEmptyBody: endpoint === '/players/:id' });
    if (player) return localizeCmsValue(player, await getRequestPublicLanguage()) as Player;
  }
  return null;
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const p = await getPlayer(id);
  if (!p) {
    return {
      title: (await getRequestPublicLanguage()) === 'en' ? 'Player not found — FK Gračanica' : 'Igrač nije pronađen — FK Gračanica',
      robots: { index: false, follow: true },
    };
  }
  const title = `${p.firstName} ${p.lastName} — FK Gračanica`;
  const canonical = `/igrac/${encodeURIComponent(p.id)}`;
  return {
    title,
    description: p.bio ?? undefined,
    alternates: { canonical },
    openGraph: {
      type: 'profile',
      locale: 'bs_BA',
      siteName: 'FK Gračanica',
      url: canonical,
      title,
      description: p.bio ?? undefined,
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description: p.bio ?? undefined,
    },
  };
}

export default async function IgracPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const data = await getPlayer(id);

  if (!data) notFound();

  const photo = data.photoPath ? mediaUrl(data.photoPath, 'medium') : undefined;

  return (
    <div className="min-h-screen bg-background pb-16 text-text">
      <div className="relative overflow-hidden border-b border-border bg-surface-deep">
        <div className="absolute inset-0 bg-gradient-to-t from-background to-transparent" />
        <div className="relative mx-auto max-w-3xl px-4 py-12 sm:px-6">
          <Link href="/tim" className="mb-4 inline-block text-xs text-text-muted hover:text-text">
            ← <PublicText bs="Tim" en="Team" />
          </Link>
          <div className="flex flex-col gap-6 sm:flex-row sm:items-center">
            {photo ? (
              <Image src={photo} alt="" width={128} height={128} priority className="h-32 w-32 shrink-0 rounded-2xl object-cover" />
            ) : (
              <div className="flex h-32 w-32 shrink-0 items-center justify-center rounded-2xl bg-primary/20 text-2xl text-primary-light">
                {data.firstName[0]}
                {data.lastName[0]}
              </div>
            )}
            <div className="min-w-0">
              <h1 className="font-display text-display font-bold text-text">
                {data.firstName} {data.lastName}
              </h1>
              {data.number ? <p className="text-text-muted">#{data.number} · {data.position ?? '—'}</p> : null}
              {data.bio ? <p className="mt-4 text-text/90">{data.bio}</p> : null}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
