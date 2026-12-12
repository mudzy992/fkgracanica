import { dynamicPublicOptionalData as publicOptionalData } from '@/lib/public-data';
import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { mediaUrl } from '../../../lib/media';
import { MapPin, Shield, Users } from 'lucide-react';
import type { SquadSlot } from '@/components/team/TeamFormationSection';
import type { ClubSeasonStats } from '@/components/team/types';
import { getRequestPublicLanguage } from '../../../lib/public-language-server';
import { localizeCmsValue } from '../../../lib/cms-localization';

export const revalidate = 60;
export const dynamicParams = true;

type Club = { id: string; name: string; slug: string; city?: string | null; stadium?: string | null; description?: string | null; logoPath?: string | null; crestPath?: string | null; isOwnClub?: boolean };
type Profile = { club: Club; stadium?: { name?: string | null; city?: string | null } | null; squad?: { formation?: { def: number; mid: number; fwd: number } | null; slots: SquadSlot[] } | null; seasonStats?: ClubSeasonStats | null };

async function getProfile(slug: string): Promise<Profile | null> {
  const language = await getRequestPublicLanguage();
  const isClub = (v: unknown): v is Club => !!v && typeof v === 'object' && 'id' in v && typeof v.id === 'string' && 'slug' in v && typeof v.slug === 'string' && 'name' in v && typeof v.name === 'string';
  const payload = await publicOptionalData(`/clubs/public/${encodeURIComponent(slug)}`, '/clubs/public/:slug', (v): v is Profile => !!v && typeof v === 'object' && 'club' in v && isClub(v.club));
  if (payload) return localizeCmsValue(payload, language) as Profile;
  const club = await publicOptionalData(`/clubs/${encodeURIComponent(slug)}`, '/clubs/:id', (v): v is Club | null => v === null || isClub(v), { allowEmptyBody: true });
  return club ? { club: localizeCmsValue(club, language) as Club } : null;
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const c = (await getProfile(slug))?.club;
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
  const profile = await getProfile(slug);
  if (!profile) notFound();
  const { club, stadium, seasonStats } = profile;
  const squad = Array.isArray(profile.squad?.slots) ? profile.squad : null;

  const logoUrl = mediaUrl(club.crestPath ?? club.logoPath, 'medium');
  const location = [stadium?.city ?? club.city, stadium?.name ?? club.stadium].filter(Boolean).join(' · ');
  const starters = squad?.slots.filter((slot) => !slot.isBench && slot.player).length ?? 0;
  const bench = squad?.slots.filter((slot) => slot.isBench && slot.player).length ?? 0;
  const formation = squad?.formation;
  const hasKpis = Boolean(squad || seasonStats?.season || seasonStats?.standing);
  return <div className="pb-20"><header className="relative overflow-hidden">
    <div className="absolute inset-0 bg-[image:var(--gradient-page-hero)]" /><div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(0,102,255,0.18),transparent_55%)]" /><div className="pointer-events-none absolute -right-24 top-0 h-72 w-72 rounded-full bg-primary/10 blur-3xl" />
    <div className="relative mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20 md:py-24"><div className="flex flex-col items-center text-center">
      {logoUrl && <div className="relative mb-6"><div className="absolute inset-0 scale-150 rounded-full bg-primary/20 blur-2xl" /><Image src={logoUrl} alt="" width={128} height={128} className="relative h-24 w-24 object-contain drop-shadow-[0_0_30px_rgba(96,165,250,0.35)] sm:h-28 sm:w-28 md:h-32 md:w-32" /></div>}
      <div className="mb-3 flex flex-wrap justify-center gap-2">{club.isOwnClub && <span className="inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium bg-success/10 text-success">Naš klub</span>}</div>
      <p className="text-xs font-semibold uppercase tracking-[0.25em] text-primary-light sm:text-sm">Profil kluba</p><h1 className="font-display mt-3 text-4xl font-bold tracking-tight text-text sm:text-5xl md:text-6xl">{club.name}</h1>
      {club.description && <p className="mt-4 max-w-2xl text-base text-text-muted sm:text-lg">{club.description}</p>}
      {location && <p className="mt-3 inline-flex items-center gap-2 text-sm text-text-muted"><MapPin size={14} />{location}</p>}
      {club.isOwnClub && <Link href="/tim" className="mt-5 inline-flex items-center gap-2 rounded-full border border-white/10 px-4 py-2 text-xs font-semibold uppercase tracking-wider text-text-muted transition hover:border-primary/30 hover:text-text"><Shield size={14} />Stranica prvog tima</Link>}
    </div>{hasKpis && <div className="mt-10 grid grid-cols-2 gap-3 sm:grid-cols-4 md:gap-4">{squad && <Kpi label="Igrača" value={starters + bench} />}{formation && <Kpi label="Formacija" value={`${formation.def}-${formation.mid}-${formation.fwd}`} />}{seasonStats?.season && <Kpi label="Sezona" value={seasonStats.season.name} />}{seasonStats?.standing && <Kpi label="Bodovi" value={seasonStats.standing.points} />}</div>}
    {squad && starters + bench > 0 && <p className="mt-4 flex items-center justify-center gap-2 text-xs uppercase tracking-wider text-text-muted"><Users size={12} />{starters} u startnoj postavi · {bench} na klupi</p>}
    </div></header></div>;
}
function Kpi({ label, value }: { label: string; value: string | number }) {
  return <div className="glass-premium rounded-xl px-4 py-3 text-center"><p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-text-muted">{label}</p><p className="font-display mt-1 text-xl font-bold text-text sm:text-2xl">{value}</p></div>;
}
