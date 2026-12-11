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

type Club = { id: string; name: string; slug: string; city?: string | null; stadium?: string | null; description?: string | null; logoPath?: string | null };

async function getClub(slug: string): Promise<Club | null> {
  const language = await getRequestPublicLanguage();
  const isClub = (v: unknown): v is Club => !!v && typeof v === 'object' && 'id' in v && typeof v.id === 'string' && 'slug' in v && typeof v.slug === 'string' && 'name' in v && typeof v.name === 'string';
  const payload = await publicOptionalData(`/clubs/public/${encodeURIComponent(slug)}`, '/clubs/public/:slug', (v): v is { club: Club } => !!v && typeof v === 'object' && 'club' in v && isClub(v.club));
  if (payload) return localizeCmsValue(payload.club, language) as Club;
  const club = await publicOptionalData(`/clubs/${encodeURIComponent(slug)}`, '/clubs/:id', (v): v is Club | null => v === null || isClub(v), { allowEmptyBody: true });
  return club ? localizeCmsValue(club, language) as Club : null;
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const c = await getClub(slug);
  if (!c) {
    return {
      title: (await getRequestPublicLanguage()) === 'en' ? 'Club not found — FK Gračanica' : 'Klub nije pronađen — FK Gračanica',
      robots: { index: false, follow: true },
    };
  }
  const title = `${c.name} — FK Gračanica`;
  const canonical = `/klub/${encodeURIComponent(c.slug)}`;
  return {
    title,
    description: c.description ?? undefined,
    alternates: { canonical },
    openGraph: {
      type: 'website',
      locale: 'bs_BA',
      siteName: 'FK Gračanica',
      url: canonical,
      title,
      description: c.description ?? undefined,
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description: c.description ?? undefined,
    },
  };
}

export default async function KlubPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const club = await getClub(slug);

  if (!club) notFound();

  const logoUrl = club.logoPath ? mediaUrl(club.logoPath, 'medium') : undefined;

  return (
    <div className="min-h-screen bg-background pb-16 text-text">
      <div className="relative overflow-hidden border-b border-border bg-surface-deep">
        {logoUrl ? (
          <Image src={logoUrl} alt="" fill priority sizes="100vw" className="object-cover opacity-20" />
        ) : null}
        <div className="absolute inset-0 bg-gradient-to-t from-background to-transparent" />
        <div className="relative mx-auto max-w-6xl px-4 py-12 sm:px-6">
          <Link href="/liga" className="mb-4 inline-block text-xs text-text-muted hover:text-text">
            ← <PublicText bs="Liga" en="League" />
          </Link>
          <h1 className="font-display text-display font-bold text-text">{club.name}</h1>
          {club.city ? <p className="text-text-muted">{club.city}</p> : null}
          {club.stadium ? <p className="text-sm text-text-muted">🏟️ {club.stadium}</p> : null}
        </div>
      </div>
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        {club.description ? (
          <div className="glass-premium rounded-2xl border border-border bg-surface p-6 text-text-muted">
            <p>{club.description}</p>
          </div>
        ) : null}
      </div>
    </div>
  );
}
