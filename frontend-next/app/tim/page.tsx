import { dynamicPublicData as publicData, dynamicPublicOptionalData as publicOptionalData } from '@/lib/public-data';
import Link from 'next/link';
import { MapPin, Shield, Users } from 'lucide-react';
import { TeamSeasonStatsSection } from '@/components/team/TeamSeasonStatsSection';
import { TeamFormationSection, type SquadSlot } from '@/components/team/TeamFormationSection';
import type { ClubSeasonStats } from '@/components/team/types';
import type { ClubParticipation } from '@/lib/club-participation';
import Image from 'next/image';
import { staticPublicMetadata } from '@/lib/public-metadata';
import { mediaUrl } from '../../lib/media';
import { PublicText } from '../../components/public/PublicText';
import { localizeCmsValue } from '../../lib/cms-localization';

export const dynamic = 'force-dynamic';

export const metadata = staticPublicMetadata(
  { bs: 'FK Gračanica — Prvi tim', en: 'FK Gračanica — First Team' },
  { bs: 'Sastav prvog tima FK Gračanica', en: 'FK Gračanica first-team squad' },
  { alternates: { canonical: '/tim' } },
);

type Club = { id: string; name: string; slug?: string | null; crestPath?: string | null; logoPath?: string | null; stadium?: string | null; city?: string | null; stadiumRel?: { name?: string | null; city?: string | null } | null };
type ClubStats = ClubSeasonStats;

async function getOwnClub(): Promise<Club | null> {
  const value = await publicData('/clubs/own', '/clubs/own', (v): v is Club | null => v === null || (!!v && typeof v === 'object' && 'id' in v && typeof v.id === 'string' && 'name' in v && typeof v.name === 'string'));
  return localizeCmsValue(value, 'bs') as typeof value;
}

async function getSquad(clubId: string): Promise<{ slots: SquadSlot[]; formation?: { def: number; mid: number; fwd: number } | null }> {
  const value = await publicData(`/clubs/${encodeURIComponent(clubId)}/squad`, '/clubs/:id/squad', (v): v is { slots: SquadSlot[]; formation?: { def: number; mid: number; fwd: number } | null } => !!v && typeof v === 'object' && 'slots' in v && Array.isArray(v.slots));
  return localizeCmsValue(value, 'bs') as typeof value;
}

async function getStats(clubId: string): Promise<ClubStats | null> {
  return publicOptionalData(`/clubs/${encodeURIComponent(clubId)}/stats`, '/clubs/:id/stats', (value): value is ClubStats => !!value && typeof value === 'object' && !Array.isArray(value));
}
function Kpi({ label, value }: { label: string; value: string | number }) {
  return <div className="glass-premium rounded-xl px-4 py-3 text-center"><p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-white/75">{label}</p><p className="font-display mt-1 text-xl font-bold text-white sm:text-2xl">{value}</p></div>;
}
export default async function TimPage() {
  const club = await getOwnClub();
  const [squad, stats, participations] = club?.id ? await Promise.all([getSquad(club.id), getStats(club.id), publicOptionalData(`/clubs/${encodeURIComponent(club.id)}/participations`, "/clubs/:id/participations", (v): v is ClubParticipation[] => Array.isArray(v))]) : [null, null, null];
  const showKpis = Boolean(squad) || Boolean(stats?.season) || Boolean(stats?.standing);
  const players = squad?.slots.filter((s) => s.player).map((s) => s.player!) ?? [];

  return (
    <div className="pb-20">
      <header className="relative overflow-hidden"><div className="absolute inset-0 bg-[image:var(--gradient-page-hero)]" /><div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(0,102,255,0.18),transparent_55%)]" /><div className="pointer-events-none absolute -right-24 top-0 h-72 w-72 rounded-full bg-primary/10 blur-3xl" /><div className="relative mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20 md:py-24"><div className="flex flex-col items-center text-center">
        {(club?.crestPath ?? club?.logoPath) && <div className="relative mb-6"><div className="absolute inset-0 scale-150 rounded-full bg-primary/20 blur-2xl" /><img src={mediaUrl(club?.crestPath ?? club?.logoPath, 'medium')} alt="" className="relative h-24 w-24 object-contain drop-shadow-[0_0_30px_rgba(96,165,250,0.35)] sm:h-28 sm:w-28 md:h-32 md:w-32" /></div>}
        <p className="text-xs font-semibold uppercase tracking-[0.25em] text-primary-light sm:text-sm">Profesionalni kadar</p><h1 className="font-display mt-3 text-4xl font-bold uppercase tracking-tight text-gradient-club sm:text-5xl md:text-6xl">{club?.name ?? 'Prvi tim'}</h1><p className="mt-4 max-w-2xl text-base text-text-muted sm:text-lg">Formacija, klupa i sezonske statistike — kompletan uvid u ekipu koja predstavlja klub.</p>
        {[club?.stadiumRel?.city ?? club?.city, club?.stadiumRel?.name ?? club?.stadium].filter(Boolean).length > 0 && <p className="mt-3 inline-flex items-center gap-2 text-sm text-white/75"><MapPin size={14} />{[club?.stadiumRel?.city ?? club?.city, club?.stadiumRel?.name ?? club?.stadium].filter(Boolean).join(' · ')}</p>}
        {club?.slug && <Link href={`/klub/${encodeURIComponent(club.slug)}`} className="mt-5 inline-flex items-center gap-2 rounded-full border border-white/10 px-4 py-2 text-xs font-semibold uppercase tracking-wider text-white/80 transition hover:border-primary/30 hover:text-white"><Shield size={14} />Profil kluba</Link>}
      </div>{showKpis && <div className="mt-10 grid grid-cols-2 gap-3 sm:grid-cols-4 md:gap-4">{squad && <Kpi label="Igrača" value={players.length} />}{squad?.formation && <Kpi label="Formacija" value={`${squad.formation.def}-${squad.formation.mid}-${squad.formation.fwd}`} />}{stats?.season && <Kpi label="Sezona" value={stats.season.name} />}{stats?.standing && <Kpi label="Bodovi" value={stats.standing.points} />}</div>}
      {squad && players.length > 0 && <p className="mt-4 flex items-center justify-center gap-2 text-xs uppercase tracking-wider text-white/75"><Users size={12} />{squad.slots.filter((slot) => !slot.isBench && slot.player).length} u startnoj postavi · {squad.slots.filter((slot) => slot.isBench && slot.player).length} na klupi</p>}
      </div></header>
      <div className="mx-auto max-w-6xl space-y-14 px-4 pt-12 sm:px-6 sm:space-y-16">
        {squad?.slots.length ? <TeamFormationSection squad={squad} /> : null}
        {!players.length ? (
          <div className="rounded-xl border border-border bg-surface p-12 text-center text-text-muted">
            <PublicText bs="Sastav trenutno nije dostupan." en="The squad is temporarily unavailable." />
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {players.map((p) => {
              const photo = p.photoPath ? mediaUrl(p.photoPath, 'medium') : undefined;
              return (
                <div key={p.id} className="glass-premium rounded-2xl border border-border bg-surface p-5 text-center">
                  {photo ? (
                    <Image src={photo} alt="" width={80} height={80} className="mx-auto h-20 w-20 rounded-full object-cover" />
                  ) : (
                    <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-primary/20 text-primary-light">
                      {p.firstName[0]}
                      {p.lastName[0]}
                    </div>
                  )}
                  <p className="mt-3 font-semibold text-text">
                    {p.firstName} {p.lastName}
                  </p>
                  {p.number ? <p className="text-sm text-text-muted">#{p.number}</p> : null}
                </div>
              );
            })}
          </div>
        )}
        {club?.id && <TeamSeasonStatsSection clubId={club.id} items={participations ?? []} initialStats={stats} />}
      </div>
    </div>
  );
}
