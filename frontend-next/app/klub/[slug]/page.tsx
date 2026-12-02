import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getApiUrl, mediaUrl } from '../../../lib/media';
import { PublicText } from '../../../components/public/PublicText';
import { getRequestPublicLanguage } from '../../../lib/public-language-server';
import { localizeCmsValue } from '../../../lib/cms-localization';

export const revalidate = 60;
export const dynamicParams = true;

type Club = { id: string; name: string; slug: string; city?: string | null; stadium?: string | null; description?: string | null; logoPath?: string | null };

async function getClub(slug: string): Promise<Club | null> {
  const language = await getRequestPublicLanguage();
  // The public slug endpoint returns an envelope, unlike the ID endpoint.
  try {
    const res = await fetch(`${getApiUrl()}/clubs/public/${encodeURIComponent(slug)}`, { next: { revalidate: 60 } });
    if (res.ok) {
      const payload = await res.json() as { club?: Club };
      if (payload.club?.id && payload.club.slug) return localizeCmsValue(payload.club, language) as Club;
    }
  } catch { /* Preserve the ID fallback on upstream failure. */ }
  try {
    const res = await fetch(`${getApiUrl()}/clubs/${encodeURIComponent(slug)}`, { next: { revalidate: 60 } });
    if (res.ok) return localizeCmsValue(await res.json(), language) as Club;
  } catch { /* Upstream/storage failure uses the explicit fallback. */ }
  return null;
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
    <main className="min-h-screen bg-background pb-16 text-text">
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
    </main>
  );
}
