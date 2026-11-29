import { publicMetadata } from '@/lib/public-metadata';
import { getApiUrl, mediaUrl } from '../../lib/media';
import { PublicText } from '../../components/public/PublicText';
import { getRequestPublicLanguage } from '../../lib/public-language-server';
import { localizeCmsValue } from '../../lib/cms-localization';

export const revalidate = 60;

export async function generateMetadata() {
  return publicMetadata({ bs: 'FK Gračanica — Prvi tim', en: 'FK Gračanica — First Team' }, { bs: 'Sastav prvog tima FK Gračanica', en: 'FK Gračanica first-team squad' });
}

type SquadSlot = { player?: { id: string; firstName: string; lastName: string; number?: number | null; photoPath?: string | null } | null; isBench?: boolean };

async function getOwnClub(): Promise<{ id: string; name: string; stadium?: string | null } | null> {
  try {
    const res = await fetch(`${getApiUrl()}/clubs/own`, { next: { revalidate: 60 } });
    if (!res.ok) return null;
    return localizeCmsValue(await res.json(), await getRequestPublicLanguage()) as { id: string; name: string; stadium?: string | null };
  } catch { return null; }
}

async function getSquad(clubId: string): Promise<{ slots: SquadSlot[] } | null> {
  if (!clubId) return null;
  try {
    const res = await fetch(`${getApiUrl()}/clubs/${clubId}/squad`, { next: { revalidate: 60 } });
    if (!res.ok) return null;
    return localizeCmsValue(await res.json(), await getRequestPublicLanguage()) as { slots: SquadSlot[] };
  } catch { return null; }
}

export default async function TimPage() {
  const club = await getOwnClub();
  const squad = club?.id ? await getSquad(club.id) : null;
  const players = squad?.slots.filter((s) => s.player).map((s) => s.player!) ?? [];

  return (
    <main className="min-h-screen bg-background pb-16 text-text">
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
                              <img src={photo} alt="" className="mx-auto h-20 w-20 rounded-full object-cover" />
                  ) : (
                    <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-primary/20 text-primary-light">
                      {p.firstName[0]}
                      {p.lastName[0]}
                    </div>
                  )}
                  <p className="mt-3 font-semibold text-white">
                    {p.firstName} {p.lastName}
                  </p>
                  {p.number ? <p className="text-sm text-text-muted">#{p.number}</p> : null}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </main>
  );
}
