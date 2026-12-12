import { dynamicPublicOptionalData as publicOptionalData } from '@/lib/public-data';
import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { mediaUrl } from '../../../lib/media';
import { ArrowLeft } from 'lucide-react';
import { ClubCrest } from '@/components/public/cms/league/shared';
import { getRequestPublicLanguage } from '../../../lib/public-language-server';
import { localizeCmsValue } from '../../../lib/cms-localization';

export const revalidate = 60;
export const dynamicParams = true;

type Player = { id: string; firstName: string; lastName: string; number?: number | null; position?: string | null; photoPath?: string | null; bio?: string | null; club?: { id: string; name: string; slug?: string | null; crestPath?: string | null; logoPath?: string | null } | null };

async function getPlayer(id: string): Promise<Player | null> {
  for (const [path, endpoint] of [
    [`/players/${encodeURIComponent(id)}/public`, '/players/:id/public'],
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

  const photo = data.photoPath ? mediaUrl(data.photoPath, 'original') : undefined;
  const portrait = data.photoPath ? mediaUrl(data.photoPath, 'medium') : undefined;
  const positionLabels: Record<string, string> = { GK: 'Golman', DEF: 'Odbrana', MID: 'Vezni', FWD: 'Napadač' };
  const position = data.position ? positionLabels[data.position] ?? data.position : null;
  return <div className="pb-20"><header className="relative min-h-[55vh] overflow-hidden md:min-h-[65vh]">
    {photo ? <><Image src={photo} alt="" fill priority sizes="100vw" className="absolute inset-0 h-full w-full object-cover object-top" /><div className="absolute inset-0 bg-gradient-to-r from-background via-background/80 to-background/30" /></> : <div className="absolute inset-0 bg-[image:var(--gradient-page-hero)]" />}
    <div className="absolute inset-0 bg-gradient-to-t from-background via-background/60 to-transparent" />
    <div className="relative mx-auto flex min-h-[55vh] max-w-6xl flex-col justify-end px-4 pb-10 pt-24 sm:px-6 md:min-h-[65vh] md:pb-14">
      <Link href="/tim" className="glass-premium absolute left-4 top-6 inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold uppercase tracking-wider text-text-muted transition hover:text-text sm:left-6"><ArrowLeft size={14} />Tim</Link>
      <div className="flex flex-col gap-6 sm:flex-row md:items-end md:gap-10">
        {portrait && <div className="border-gradient-club hidden shrink-0 overflow-hidden rounded-2xl shadow-2xl md:block md:h-52 md:w-40"><Image src={portrait} alt="" width={160} height={208} className="h-full w-full object-cover object-top" /></div>}
        <div className="space-y-3">{data.number != null && <span className="font-display text-6xl font-bold leading-none text-primary-light/30 md:text-8xl">{data.number}</span>}
          {position && <span className="inline-block rounded-full border border-primary/30 bg-primary/10 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-primary-light">{position}</span>}
          <h1 className="font-display text-4xl font-bold uppercase leading-tight text-text sm:text-5xl md:text-6xl">{data.firstName}<br />{data.lastName}</h1>
          {data.club && <Link href={`/klub/${encodeURIComponent(data.club.slug ?? data.club.id)}`} className="inline-flex items-center gap-2 text-sm text-text-muted transition hover:text-primary-light"><ClubCrest club={{ name: data.club.name, crestPath: data.club.crestPath ?? data.club.logoPath }} size="sm" />{data.club.name}</Link>}
        </div>
      </div>
    </div></header></div>;
}
