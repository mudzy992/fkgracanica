import { dynamicPublicData as publicData } from '@/lib/public-data';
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

type SquadSlot = { player?: { id: string; firstName: string; lastName: string; number?: number | null; photoPath?: string | null } | null; isBench?: boolean };

async function getOwnClub(): Promise<{ id: string; name: string; stadium?: string | null } | null> {
  const value = await publicData('/clubs/own', '/clubs/own', (v): v is { id: string; name: string; stadium?: string | null } | null => v === null || (!!v && typeof v === 'object' && 'id' in v && typeof v.id === 'string' && 'name' in v && typeof v.name === 'string'));
  return localizeCmsValue(value, 'bs') as typeof value;
}

async function getSquad(clubId: string): Promise<{ slots: SquadSlot[] }> {
  const value = await publicData(`/clubs/${encodeURIComponent(clubId)}/squad`, '/clubs/:id/squad', (v): v is { slots: SquadSlot[] } => !!v && typeof v === 'object' && 'slots' in v && Array.isArray(v.slots));
  return localizeCmsValue(value, 'bs') as typeof value;
}

export default async function TimPage() {
  const club = await getOwnClub();
  const squad = club?.id ? await getSquad(club.id) : null;
  const players = squad?.slots.filter((s) => s.player).map((s) => s.player!) ?? [];

  return (
    <div className="min-h-screen bg-background pb-16 text-text">
      <div className="border-b border-border bg-surface">
        <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
          <h1 className="font-display text-display font-bold"><PublicText bs="Prvi tim" en="First team" /></h1>
          <p className="mt-2 text-text-muted">{club?.name ?? 'FK Gračanica'} — <PublicText bs="sastav prvog tima." en="first-team squad." /></p>
          <p className="mt-1 text-xs text-text-muted"><PublicText bs={`${players.length} igrača`} en={`${players.length} players`} /></p>
        </div>
      </div>

      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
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
      </div>
    </div>
  );
}
