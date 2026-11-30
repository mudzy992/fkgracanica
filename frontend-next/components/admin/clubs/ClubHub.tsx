'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { Button } from '../../../components/ui/button';
import { Card } from '../../../components/ui/card';
import { useAuth } from '../../../lib/auth';
import { mediaUrl } from '../../../lib/media';
import { hasPermission } from '../../../lib/permissions';
import {
  clubBodyFromForm,
  clubRecordToForm,
  EMPTY_CLUB_FORM,
  EMPTY_PLAYER_FORM,
  isValidFormation,
  isValidShirtNumber,
  playerBodyFromForm,
  type ClubForm,
  type PlayerForm,
} from '../../../lib/club-admin-model';
import {
  api,
  ImagePathField,
  POSITION_LABELS,
  SlotGroup,
  type Club,
  type Player,
  type Squad,
  type Stadium,
  type Stats,
  type Tab,
} from './club-hub-shared';

export { ImagePathField } from './club-hub-shared';
export { ClubsAdminList } from './ClubsAdminList';

export function ClubAdminHub({ clubId }: { clubId: string }) {
  const router = useRouter();
  const { user } = useAuth();
  const canManageClubs = hasPermission(user?.permissions, 'clubs.manage');
  const canManagePlayers = hasPermission(user?.permissions, 'players.manage');
  const canReadMedia =
    hasPermission(user?.permissions, 'media.read') ||
    hasPermission(user?.permissions, 'media.manage');
  const client = useQueryClient();
  const [tab, setTab] = useState<Tab>(canManageClubs ? 'basic' : 'players');
  const [error, setError] = useState('');
  const clubQuery = useQuery({
    queryKey: ['admin', 'club', clubId],
    queryFn: () => api<Club>(`/clubs/${clubId}`),
  });
  const [clubForm, setClubForm] = useState<ClubForm>(EMPTY_CLUB_FORM);
  const [clubDirty, setClubDirty] = useState(false);
  useEffect(() => {
    if (clubQuery.data && !clubDirty) setClubForm(clubRecordToForm(clubQuery.data));
  }, [clubQuery.data, clubDirty]);
  const stadiumQuery = useQuery({
    queryKey: ['admin', 'club', clubId, 'stadium'],
    enabled: tab === 'stadium' && canManageClubs,
    queryFn: () => api<Stadium | null>(`/clubs/${clubId}/stadium`),
  });
  const playersQuery = useQuery({
    queryKey: ['admin', 'club', clubId, 'players'],
    enabled: tab === 'players',
    queryFn: () => api<Player[]>(`/players?clubId=${encodeURIComponent(clubId)}`),
  });
  const squadQuery = useQuery({
    queryKey: ['admin', 'club', clubId, 'squad'],
    enabled: tab === 'formation' && canManageClubs,
    queryFn: () => api<Squad>(`/clubs/${clubId}/squad`),
  });
  const statsQuery = useQuery({
    queryKey: ['admin', 'club', clubId, 'stats'],
    enabled: tab === 'stats',
    queryFn: () => api<Stats>(`/clubs/${clubId}/stats`),
  });
  const [stadiumForm, setStadiumForm] = useState({
    name: '',
    address: '',
    city: '',
    capacity: '',
    description: '',
    imagePath: '',
  });
  const [stadiumDirty, setStadiumDirty] = useState(false);
  useEffect(() => {
    if (stadiumQuery.data && !stadiumDirty)
      setStadiumForm({
        name: stadiumQuery.data.name ?? '',
        address: stadiumQuery.data.address ?? '',
        city: stadiumQuery.data.city ?? '',
        capacity: stadiumQuery.data.capacity == null ? '' : String(stadiumQuery.data.capacity),
        description: stadiumQuery.data.description ?? '',
        imagePath: stadiumQuery.data.imagePath ?? '',
      });
  }, [stadiumQuery.data, stadiumDirty]);
  const [formation, setFormation] = useState({ def: '4', mid: '3', fwd: '3' });
  useEffect(() => {
    if (squadQuery.data)
      setFormation({
        def: String(squadQuery.data.formation.def),
        mid: String(squadQuery.data.formation.mid),
        fwd: String(squadQuery.data.formation.fwd),
      });
  }, [squadQuery.data]);
  const [playerOpen, setPlayerOpen] = useState(false);
  const [editingPlayer, setEditingPlayer] = useState<Player | null>(null);
  const [playerForm, setPlayerForm] = useState<PlayerForm>(EMPTY_PLAYER_FORM);
  const club = clubQuery.data;

  const invalidateClub = async () => {
    await client.invalidateQueries({ queryKey: ['admin', 'club', clubId] });
    await client.invalidateQueries({ queryKey: ['admin', 'clubs'] });
    await client.invalidateQueries({ queryKey: ['admin', 'club', clubId, 'players'] });
    await client.invalidateQueries({ queryKey: ['admin', 'club', clubId, 'squad'] });
  };
  const updateClub = useMutation({
    mutationFn: () =>
      api(`/clubs/${clubId}`, {
        method: 'PATCH',
        body: JSON.stringify(clubBodyFromForm(clubForm)),
      }),
    onSuccess: async () => {
      setError('');
      setClubDirty(false);
      await invalidateClub();
    },
  });
  const saveStadium = useMutation({
    mutationFn: () =>
      api(`/clubs/${clubId}/stadium`, {
        method: 'PUT',
        body: JSON.stringify({
          name: stadiumForm.name.trim() || 'Stadion',
          address: stadiumForm.address.trim() || null,
          city: stadiumForm.city.trim() || null,
          capacity: stadiumForm.capacity ? Number(stadiumForm.capacity) : null,
          description: stadiumForm.description.trim() || null,
          imagePath: stadiumForm.imagePath.trim() || null,
        }),
      }),
    onSuccess: async () => {
      setError('');
      setStadiumDirty(false);
      await client.invalidateQueries({ queryKey: ['admin', 'club', clubId, 'stadium'] });
      await invalidateClub();
    },
  });
  const saveFormation = useMutation({
    mutationFn: () =>
      api(`/clubs/${clubId}/formation`, {
        method: 'PUT',
        body: JSON.stringify({
          def: Number(formation.def),
          mid: Number(formation.mid),
          fwd: Number(formation.fwd),
        }),
      }),
    onSuccess: async () => {
      setError('');
      await client.invalidateQueries({ queryKey: ['admin', 'club', clubId, 'squad'] });
    },
  });
  const assignSlot = useMutation({
    mutationFn: ({
      slotIndex,
      isBench,
      playerId,
    }: {
      slotIndex: number;
      isBench: boolean;
      playerId: string | null;
    }) =>
      api(`/clubs/${clubId}/squad`, {
        method: 'PUT',
        body: JSON.stringify({ assignments: [{ slotIndex, isBench, playerId }] }),
      }),
    onSuccess: async () => {
      await client.invalidateQueries({ queryKey: ['admin', 'club', clubId, 'squad'] });
      await client.invalidateQueries({ queryKey: ['admin', 'club', clubId, 'players'] });
    },
  });
  const savePlayer = useMutation({
    mutationFn: () =>
      api(editingPlayer ? `/players/${editingPlayer.id}` : '/players', {
        method: editingPlayer ? 'PATCH' : 'POST',
        body: JSON.stringify(playerBodyFromForm(playerForm, clubId)),
      }),
    onSuccess: async () => {
      setError('');
      setPlayerOpen(false);
      await client.invalidateQueries({ queryKey: ['admin', 'club', clubId, 'players'] });
      await client.invalidateQueries({ queryKey: ['admin', 'club', clubId, 'squad'] });
      await invalidateClub();
    },
  });
  const removePlayer = useMutation({
    mutationFn: (id: string) => api(`/players/${id}`, { method: 'DELETE' }),
    onSuccess: async () => {
      await client.invalidateQueries({ queryKey: ['admin', 'club', clubId, 'players'] });
      await client.invalidateQueries({ queryKey: ['admin', 'club', clubId, 'squad'] });
      await invalidateClub();
    },
  });
  const act = async (action: () => Promise<unknown>) => {
    setError('');
    try {
      await action();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Akcija nije uspjela.');
    }
  };
  const openPlayer = (player?: Player) => {
    setEditingPlayer(player ?? null);
    setPlayerForm(
      player
        ? {
            firstName: player.firstName,
            lastName: player.lastName,
            position: player.position ?? 'MID',
            number: player.number == null ? '' : String(player.number),
            photoPath: player.photoPath ?? '',
            bio: player.bio ?? '',
            isActive: player.isActive,
          }
        : EMPTY_PLAYER_FORM,
    );
    setError('');
    setPlayerOpen(true);
  };
  const savePlayerForm = (event: FormEvent) => {
    event.preventDefault();
    if (
      !playerForm.firstName.trim() ||
      !playerForm.lastName.trim() ||
      !isValidShirtNumber(playerForm.number)
    ) {
      setError('Unesite ime, prezime i ispravan broj dresa (1–99).');
      return;
    }
    savePlayer.mutate();
  };
  const mutateClubForm = <K extends keyof ClubForm>(key: K, value: ClubForm[K]) => {
    setClubDirty(true);
    setClubForm((current) => ({ ...current, [key]: value }));
  };
  const currentTabs: { id: Tab; label: string }[] = [
    ...(canManageClubs
      ? [
          { id: 'basic' as const, label: 'Osnovno' },
          { id: 'stadium' as const, label: 'Stadion' },
          { id: 'formation' as const, label: 'Formacija' },
        ]
      : []),
    ...(canManagePlayers ? [{ id: 'players' as const, label: 'Igrači' }] : []),
    { id: 'stats', label: 'Statistike' },
  ];

  if (!canManageClubs && !canManagePlayers)
    return (
      <Card className="p-8 text-center">
        <h1 className="font-display text-xl font-bold">Pristup nije dozvoljen</h1>
        <Button
          className="mt-3"
          size="sm"
          variant="outline"
          onClick={() => router.push('/admin/klub')}
        >
          Nazad
        </Button>
      </Card>
    );
  if (clubQuery.isLoading)
    return (
      <div aria-busy="true" className="mx-auto max-w-7xl animate-pulse space-y-4">
        <div className="h-10 w-1/3 rounded bg-surface-deep" />
        <div className="h-72 rounded-2xl bg-surface-deep" />
      </div>
    );
  if (clubQuery.isError || !club)
    return (
      <Card className="mx-auto max-w-3xl p-8 text-center">
        <p role="alert" className="text-sm text-danger">
          Klub nije pronađen ili nije moguće učitati podatke.
        </p>
        <Button
          className="mt-3"
          size="sm"
          variant="outline"
          onClick={() => void clubQuery.refetch()}
        >
          Pokušaj ponovo
        </Button>
        <Button
          className="ml-2 mt-3"
          size="sm"
          variant="ghost"
          onClick={() => router.push('/admin/klub')}
        >
          Nazad
        </Button>
      </Card>
    );
  const slots = squadQuery.data?.slots ?? [];
  const players = playersQuery.data ?? [];
  return (
    <div className="mx-auto max-w-7xl space-y-5">
      <header className="flex flex-wrap items-center gap-3">
        <Button size="sm" variant="ghost" onClick={() => router.push('/admin/klub')}>
          ← Klubovi
        </Button>
        {club.crestPath ? (
          <img
            src={mediaUrl(club.crestPath, 'thumb')}
            alt=""
            className="h-12 w-12 rounded-full bg-surface-deep object-contain p-1"
          />
        ) : null}
        <div className="min-w-0 flex-1">
          <h1 className="truncate font-display text-2xl font-bold">{club.name}</h1>
          <p className="text-sm text-text-muted">
            {club.city || 'Grad nije naveden'}
            {club.isOwnClub ? ' · Naš klub' : ''}
          </p>
        </div>
      </header>
      {error ||
      updateClub.error ||
      saveStadium.error ||
      saveFormation.error ||
      assignSlot.error ||
      savePlayer.error ||
      removePlayer.error ? (
        <p
          role="alert"
          className="rounded-xl border border-danger/30 bg-danger/10 p-3 text-sm text-danger"
        >
          {error ||
            updateClub.error?.message ||
            saveStadium.error?.message ||
            saveFormation.error?.message ||
            assignSlot.error?.message ||
            savePlayer.error?.message ||
            removePlayer.error?.message}
        </p>
      ) : null}
      <Card className="flex flex-wrap gap-2 p-3" role="tablist" aria-label="Sekcije klupskog huba">
        {currentTabs.map((entry) => (
          <Button
            key={entry.id}
            role="tab"
            aria-selected={tab === entry.id}
            size="sm"
            variant={tab === entry.id ? 'default' : 'outline'}
            onClick={() => setTab(entry.id)}
          >
            {entry.label}
          </Button>
        ))}
      </Card>

      {tab === 'basic' && canManageClubs ? (
        <Card className="max-w-3xl space-y-4 p-5">
          <h2 className="font-semibold">Osnovni podaci</h2>
          <label className="block text-sm">
            Puni naziv
            <input
              value={clubForm.name}
              onChange={(event) => mutateClubForm('name', event.target.value)}
              className="mt-1 min-h-10 w-full rounded-xl border border-[var(--border-subtle)] bg-surface-deep px-3"
            />
          </label>
          <label className="block text-sm">
            Kratki naziv
            <input
              maxLength={8}
              value={clubForm.shortName}
              onChange={(event) => mutateClubForm('shortName', event.target.value)}
              className="mt-1 min-h-10 w-full rounded-xl border border-[var(--border-subtle)] bg-surface-deep px-3"
            />
          </label>
          <label className="block text-sm">
            Grad
            <input
              value={clubForm.city}
              onChange={(event) => mutateClubForm('city', event.target.value)}
              className="mt-1 min-h-10 w-full rounded-xl border border-[var(--border-subtle)] bg-surface-deep px-3"
            />
          </label>
          <label className="block text-sm">
            Opis
            <textarea
              rows={4}
              value={clubForm.description}
              onChange={(event) => mutateClubForm('description', event.target.value)}
              className="mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-surface-deep px-3 py-2"
            />
          </label>
          <ImagePathField
            label="Grb"
            value={clubForm.crestPath}
            onChange={(crestPath) => mutateClubForm('crestPath', crestPath)}
            canBrowse={canReadMedia}
          />
          <label className="flex items-center gap-3 rounded-xl border border-[var(--border-subtle)] p-3">
            <input
              type="checkbox"
              checked={clubForm.isOwnClub}
              onChange={(event) => mutateClubForm('isOwnClub', event.target.checked)}
              className="accent-primary"
            />
            <span className="text-sm">
              Ovo je naš klub{' '}
              <span className="block text-xs text-text-muted">
                Označavanje ovog kluba uklanja tu oznaku s prethodnog.
              </span>
            </span>
          </label>
          <Button
            disabled={!clubForm.name.trim() || updateClub.isPending}
            onClick={() => updateClub.mutate()}
          >
            {updateClub.isPending ? 'Spremanje…' : 'Sačuvaj osnovne podatke'}
          </Button>
        </Card>
      ) : null}

      {tab === 'stadium' && canManageClubs ? (
        <Card className="max-w-3xl space-y-4 p-5">
          <div>
            <h2 className="font-semibold">Stadion</h2>
            <p className="text-sm text-text-muted">
              Podaci stadiona prikazuju se na javnom profilu kluba.
            </p>
          </div>
          {stadiumQuery.isLoading ? (
            <p className="text-sm text-text-muted">Učitavanje…</p>
          ) : (
            <>
              <label className="block text-sm">
                Naziv
                <input
                  value={stadiumForm.name}
                  onChange={(event) => {
                    setStadiumDirty(true);
                    setStadiumForm((current) => ({ ...current, name: event.target.value }));
                  }}
                  placeholder="Naziv stadiona"
                  className="mt-1 min-h-10 w-full rounded-xl border border-[var(--border-subtle)] bg-surface-deep px-3"
                />
              </label>
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block text-sm">
                  Adresa
                  <input
                    value={stadiumForm.address}
                    onChange={(event) => {
                      setStadiumDirty(true);
                      setStadiumForm((current) => ({ ...current, address: event.target.value }));
                    }}
                    className="mt-1 min-h-10 w-full rounded-xl border border-[var(--border-subtle)] bg-surface-deep px-3"
                  />
                </label>
                <label className="block text-sm">
                  Grad
                  <input
                    value={stadiumForm.city}
                    onChange={(event) => {
                      setStadiumDirty(true);
                      setStadiumForm((current) => ({ ...current, city: event.target.value }));
                    }}
                    className="mt-1 min-h-10 w-full rounded-xl border border-[var(--border-subtle)] bg-surface-deep px-3"
                  />
                </label>
              </div>
              <label className="block text-sm">
                Kapacitet
                <input
                  type="number"
                  min={0}
                  step={1}
                  value={stadiumForm.capacity}
                  onChange={(event) => {
                    setStadiumDirty(true);
                    setStadiumForm((current) => ({ ...current, capacity: event.target.value }));
                  }}
                  className="mt-1 min-h-10 w-full rounded-xl border border-[var(--border-subtle)] bg-surface-deep px-3"
                />
              </label>
              <label className="block text-sm">
                Opis
                <textarea
                  rows={3}
                  value={stadiumForm.description}
                  onChange={(event) => {
                    setStadiumDirty(true);
                    setStadiumForm((current) => ({ ...current, description: event.target.value }));
                  }}
                  className="mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-surface-deep px-3 py-2"
                />
              </label>
              <ImagePathField
                label="Fotografija stadiona"
                value={stadiumForm.imagePath}
                onChange={(imagePath) => {
                  setStadiumDirty(true);
                  setStadiumForm((current) => ({ ...current, imagePath }));
                }}
                canBrowse={canReadMedia}
              />
              <Button
                disabled={
                  saveStadium.isPending ||
                  (stadiumForm.capacity !== '' &&
                    (!Number.isInteger(Number(stadiumForm.capacity)) ||
                      Number(stadiumForm.capacity) < 0))
                }
                onClick={() => saveStadium.mutate()}
              >
                {saveStadium.isPending ? 'Spremanje…' : 'Sačuvaj stadion'}
              </Button>
            </>
          )}
        </Card>
      ) : null}

      {tab === 'players' && canManagePlayers ? (
        <Card className="overflow-hidden p-0">
          <header className="flex flex-wrap items-center justify-between gap-3 p-4">
            <div>
              <h2 className="font-semibold">Igrači</h2>
              <p className="text-sm text-text-muted">{players.length} u rosteru</p>
            </div>
            <Button size="sm" onClick={() => openPlayer()}>
              + Novi igrač
            </Button>
          </header>
          {playersQuery.isLoading ? (
            <p className="p-4 text-sm text-text-muted">Učitavanje rostera…</p>
          ) : playersQuery.isError ? (
            <p role="alert" className="p-4 text-sm text-danger">
              Roster nije dostupan.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[650px] text-left text-sm">
                <thead className="bg-surface/50 text-xs text-text-muted">
                  <tr>
                    <th className="px-4 py-3">Igrač</th>
                    <th className="px-4 py-3">Pozicija</th>
                    <th className="px-4 py-3">Broj</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Akcije</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)]">
                  {players.map((player) => (
                    <tr key={player.id}>
                      <td className="px-4 py-3 font-medium">
                        {player.firstName} {player.lastName}
                      </td>
                      <td className="px-4 py-3">
                        {POSITION_LABELS[player.position ?? ''] ?? player.position ?? '—'}
                      </td>
                      <td className="px-4 py-3">{player.number ?? '—'}</td>
                      <td className="px-4 py-3">{player.isActive ? 'Aktivan' : 'Neaktivan'}</td>
                      <td className="px-4 py-3">
                        <div className="flex justify-end gap-2">
                          <Button size="sm" variant="outline" onClick={() => openPlayer(player)}>
                            Uredi
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            disabled={removePlayer.isPending}
                            onClick={() => {
                              if (
                                window.confirm(
                                  `Obrisati igrača ${player.firstName} ${player.lastName}?`,
                                )
                              )
                                void act(() => removePlayer.mutateAsync(player.id));
                            }}
                          >
                            Obriši
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {!players.length ? (
                    <tr>
                      <td colSpan={5} className="p-8 text-center text-text-muted">
                        Nema igrača u rosteru.
                      </td>
                    </tr>
                  ) : null}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      ) : null}

      {tab === 'formation' && canManageClubs ? (
        <div className="space-y-4">
          <Card className="space-y-4 p-5">
            <div>
              <h2 className="font-semibold">Formacija</h2>
              <p className="text-sm text-text-muted">
                Tri linije moraju ukupno imati 10 igrača, pored golmana.
              </p>
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
              {(['def', 'mid', 'fwd'] as const).map((key) => (
                <label key={key} className="text-sm">
                  {key === 'def' ? 'Odbrana' : key === 'mid' ? 'Vezni red' : 'Napad'}
                  <input
                    type="number"
                    min={1}
                    max={8}
                    value={formation[key]}
                    onChange={(event) =>
                      setFormation((current) => ({ ...current, [key]: event.target.value }))
                    }
                    className="mt-1 min-h-10 w-full rounded-xl border border-[var(--border-subtle)] bg-surface-deep px-3"
                  />
                </label>
              ))}
            </div>
            <p className="text-sm font-semibold">
              Formacija: {formation.def}-{formation.mid}-{formation.fwd}
            </p>
            <Button
              disabled={
                !isValidFormation(formation.def, formation.mid, formation.fwd) ||
                saveFormation.isPending
              }
              onClick={() => saveFormation.mutate()}
            >
              {saveFormation.isPending ? 'Primjena…' : 'Primijeni formaciju'}
            </Button>
          </Card>
          <Card className="space-y-4 p-5">
            <div>
              <h2 className="font-semibold">Sastav i klupa</h2>
              <p className="text-sm text-text-muted">
                Izborom igrača na novom mjestu uklanja ga se s prethodne pozicije.
              </p>
            </div>
            {squadQuery.isLoading ? (
              <p className="text-sm text-text-muted">Učitavanje formacije…</p>
            ) : squadQuery.isError ? (
              <p role="alert" className="text-sm text-danger">
                Sastav nije učitan.
              </p>
            ) : (
              <div className="grid gap-5 lg:grid-cols-2">
                <SlotGroup
                  title="Početnih jedanaest"
                  slots={slots.filter((slot) => !slot.isBench)}
                  players={players}
                  pending={assignSlot.isPending}
                  onAssign={(slot, playerId) =>
                    assignSlot.mutate({
                      slotIndex: slot.slotIndex,
                      isBench: slot.isBench,
                      playerId,
                    })
                  }
                />
                <SlotGroup
                  title="Klupa"
                  slots={slots
                    .filter((slot) => slot.isBench)
                    .sort((a, b) => (a.benchOrder ?? a.slotIndex) - (b.benchOrder ?? b.slotIndex))}
                  players={players}
                  pending={assignSlot.isPending}
                  onAssign={(slot, playerId) =>
                    assignSlot.mutate({
                      slotIndex: slot.slotIndex,
                      isBench: slot.isBench,
                      playerId,
                    })
                  }
                />
              </div>
            )}
          </Card>
        </div>
      ) : null}

      {tab === 'stats' ? (
        <Card className="space-y-4 p-5">
          <h2 className="font-semibold">Statistike kluba</h2>
          {statsQuery.isLoading ? (
            <p className="text-sm text-text-muted">Učitavanje statistike…</p>
          ) : statsQuery.isError ? (
            <p role="alert" className="text-sm text-danger">
              Statistike nisu dostupne.
            </p>
          ) : statsQuery.data?.season ? (
            <>
              <p className="text-sm text-text-muted">Sezona: {statsQuery.data.season.name}</p>
              {statsQuery.data.standing ? (
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {[
                    ['Odigrano', statsQuery.data.standing.played],
                    ['Pobjede', statsQuery.data.standing.won],
                    ['Neriješeno', statsQuery.data.standing.drawn],
                    ['Porazi', statsQuery.data.standing.lost],
                    [
                      'Gol razlika',
                      `${statsQuery.data.standing.goalsFor}:${statsQuery.data.standing.goalsAgainst}`,
                    ],
                    ['Bodovi', statsQuery.data.standing.points],
                  ].map(([label, value]) => (
                    <div
                      key={label}
                      className="rounded-xl border border-[var(--border-subtle)] p-3"
                    >
                      <p className="text-xs text-text-muted">{label}</p>
                      <p className="mt-1 text-lg font-semibold">{value}</p>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-text-muted">Nema plasmana za sezonu.</p>
              )}
              <div className="overflow-x-auto">
                <table className="w-full min-w-[580px] text-left text-sm">
                  <thead className="text-xs text-text-muted">
                    <tr>
                      <th className="py-2">Igrač</th>
                      <th>Utakmice</th>
                      <th>Golovi</th>
                      <th>Asistencije</th>
                      <th>Minute</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-subtle)]">
                    {(statsQuery.data.players ?? []).map((player) => (
                      <tr key={player.id}>
                        <td className="py-2">
                          {player.firstName} {player.lastName}
                        </td>
                        <td>{player.stats?.appearances ?? 0}</td>
                        <td>{player.stats?.goals ?? 0}</td>
                        <td>{player.stats?.assists ?? 0}</td>
                        <td>{player.stats?.minutes ?? 0}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          ) : (
            <p className="text-sm text-text-muted">Nema aktivne sezone ni dostupnih statistika.</p>
          )}
        </Card>
      ) : null}

      {playerOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-3">
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="player-form-title"
            className="max-h-[92dvh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-[var(--border-subtle)] bg-background p-5"
          >
            <header className="flex items-center justify-between">
              <h2 id="player-form-title" className="font-display text-xl font-semibold">
                {editingPlayer ? 'Uredi igrača' : 'Novi igrač'}
              </h2>
              <Button type="button" size="sm" variant="ghost" onClick={() => setPlayerOpen(false)}>
                Zatvori
              </Button>
            </header>
            <form onSubmit={savePlayerForm} className="mt-4 space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="text-sm">
                  Ime
                  <input
                    required
                    value={playerForm.firstName}
                    onChange={(event) =>
                      setPlayerForm((current) => ({ ...current, firstName: event.target.value }))
                    }
                    className="mt-1 min-h-10 w-full rounded-xl border border-[var(--border-subtle)] bg-surface-deep px-3"
                  />
                </label>
                <label className="text-sm">
                  Prezime
                  <input
                    required
                    value={playerForm.lastName}
                    onChange={(event) =>
                      setPlayerForm((current) => ({ ...current, lastName: event.target.value }))
                    }
                    className="mt-1 min-h-10 w-full rounded-xl border border-[var(--border-subtle)] bg-surface-deep px-3"
                  />
                </label>
                <label className="text-sm">
                  Pozicija
                  <select
                    value={playerForm.position}
                    onChange={(event) =>
                      setPlayerForm((current) => ({ ...current, position: event.target.value }))
                    }
                    className="mt-1 min-h-10 w-full rounded-xl border border-[var(--border-subtle)] bg-surface-deep px-3"
                  >
                    {Object.entries(POSITION_LABELS).map(([key, label]) => (
                      <option key={key} value={key}>
                        {label}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="text-sm">
                  Broj dresa
                  <input
                    type="number"
                    min={1}
                    max={99}
                    value={playerForm.number}
                    onChange={(event) =>
                      setPlayerForm((current) => ({ ...current, number: event.target.value }))
                    }
                    className="mt-1 min-h-10 w-full rounded-xl border border-[var(--border-subtle)] bg-surface-deep px-3"
                  />
                </label>
              </div>
              <ImagePathField
                label="Fotografija igrača"
                value={playerForm.photoPath}
                onChange={(photoPath) => setPlayerForm((current) => ({ ...current, photoPath }))}
                canBrowse={canReadMedia}
              />
              <label className="block text-sm">
                Biografija
                <textarea
                  rows={4}
                  value={playerForm.bio}
                  onChange={(event) =>
                    setPlayerForm((current) => ({ ...current, bio: event.target.value }))
                  }
                  className="mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-surface-deep px-3 py-2"
                />
              </label>
              <label className="flex items-center gap-3 rounded-xl border border-[var(--border-subtle)] p-3">
                <input
                  type="checkbox"
                  checked={playerForm.isActive}
                  onChange={(event) =>
                    setPlayerForm((current) => ({ ...current, isActive: event.target.checked }))
                  }
                  className="accent-primary"
                />
                <span className="text-sm">Aktivan igrač</span>
              </label>
              {error ? (
                <p role="alert" className="text-sm text-danger">
                  {error}
                </p>
              ) : null}
              <footer className="flex justify-end gap-2 border-t border-[var(--border-subtle)] pt-4">
                <Button type="button" variant="outline" onClick={() => setPlayerOpen(false)}>
                  Odustani
                </Button>
                <Button
                  type="submit"
                  disabled={
                    savePlayer.isPending ||
                    !playerForm.firstName.trim() ||
                    !playerForm.lastName.trim() ||
                    !isValidShirtNumber(playerForm.number)
                  }
                >
                  {savePlayer.isPending ? 'Spremanje…' : editingPlayer ? 'Sačuvaj' : 'Kreiraj'}
                </Button>
              </footer>
            </form>
          </section>
        </div>
      ) : null}
    </div>
  );
}
