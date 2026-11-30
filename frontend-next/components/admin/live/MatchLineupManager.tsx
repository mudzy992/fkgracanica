'use client';

import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Button } from '../../../components/ui/button';
import { Card } from '../../../components/ui/card';
import { getAuthHeader } from '../../../lib/api';
import { getApiUrl } from '../../../lib/media';

type Player = {
  id: string;
  firstName: string;
  lastName: string;
  number?: number | null;
  isActive?: boolean;
};
type Slot = {
  playerId: string;
  clubId: string;
  isStarter?: boolean;
  positionX?: number;
  positionY?: number;
  player?: Player;
};
type Match = {
  id: string;
  status: string;
  homeClubId: string;
  awayClubId: string;
  homeClub?: { name: string };
  awayClub?: { name: string };
  lineup?: Slot[];
};
async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${getApiUrl()}${path}`, {
    ...init,
    headers: { ...(init?.body ? { 'Content-Type': 'application/json' } : {}), ...getAuthHeader() },
    cache: 'no-store',
  });
  const text = await response.text();
  if (!response.ok) throw new Error(text || `Greška ${response.status}`);
  return (text ? JSON.parse(text) : null) as T;
}
function useRoster(clubId: string) {
  return useQuery({
    queryKey: ['admin', 'lineup-roster', clubId],
    queryFn: () => api<Player[]>(`/players?clubId=${encodeURIComponent(clubId)}`),
    enabled: !!clubId,
  });
}
function TeamRoster({
  title,
  players,
  selected,
  starters,
  onSelect,
  onStarter,
  disabled,
}: {
  title: string;
  players: Player[];
  selected: Set<string>;
  starters: Set<string>;
  onSelect: (id: string, value: boolean) => void;
  onStarter: (id: string, value: boolean) => void;
  disabled: boolean;
}) {
  return (
    <Card className="space-y-3 p-4">
      <div className="flex items-center justify-between">
        <h3 className="font-semibold">{title}</h3>
        <span className="text-xs text-text-muted">
          {starters.size} startera · {selected.size - starters.size} klupa
        </span>
      </div>
      {players.length ? (
        <div className="max-h-72 space-y-1 overflow-y-auto">
          {players.map((player) => (
            <div
              key={player.id}
              className="grid grid-cols-[1fr_auto_auto] items-center gap-3 rounded-lg border border-[var(--border-subtle)] px-3 py-2"
            >
              <span className="min-w-0 truncate text-sm">
                {player.number ? `#${player.number} ` : ''}
                {player.firstName} {player.lastName}
              </span>
              <label className="flex items-center gap-1 text-xs text-text-muted">
                <input
                  type="checkbox"
                  checked={selected.has(player.id)}
                  disabled={disabled}
                  onChange={(event) => onSelect(player.id, event.target.checked)}
                />
                Sastav
              </label>
              <label className="flex items-center gap-1 text-xs text-text-muted">
                <input
                  type="checkbox"
                  checked={starters.has(player.id)}
                  disabled={disabled || !selected.has(player.id)}
                  onChange={(event) => onStarter(player.id, event.target.checked)}
                />
                Starter
              </label>
            </div>
          ))}
        </div>
      ) : (
        <p className="text-sm text-text-muted">Nema igrača u rosteru.</p>
      )}
    </Card>
  );
}
export function MatchLineupManager({ match }: { match: Match }) {
  const qc = useQueryClient();
  const homeQuery = useRoster(match.homeClubId);
  const awayQuery = useRoster(match.awayClubId);
  const current = match.lineup ?? [];
  const init = (clubId: string) =>
    new Set(current.filter((slot) => slot.clubId === clubId).map((slot) => slot.playerId));
  const initStarters = (clubId: string) =>
    new Set(
      current
        .filter((slot) => slot.clubId === clubId && slot.isStarter)
        .map((slot) => slot.playerId),
    );
  const [homeSelected, setHomeSelected] = useState(() => init(match.homeClubId));
  const [awaySelected, setAwaySelected] = useState(() => init(match.awayClubId));
  const [homeStarters, setHomeStarters] = useState(() => initStarters(match.homeClubId));
  const [awayStarters, setAwayStarters] = useState(() => initStarters(match.awayClubId));
  const [error, setError] = useState('');
  const save = useMutation({
    mutationFn: () => {
      const slots = [
        ...buildSlots(match.homeClubId, homeQuery.data ?? [], homeSelected, homeStarters, current),
        ...buildSlots(match.awayClubId, awayQuery.data ?? [], awaySelected, awayStarters, current),
      ];
      return api(`/matches/${match.id}/lineup`, { method: 'PUT', body: JSON.stringify({ slots }) });
    },
    onSuccess: async () => {
      setError('');
      await qc.invalidateQueries({ queryKey: ['admin', 'live-match', match.id] });
    },
  });
  const toggleSelected =
    (
      setter: React.Dispatch<React.SetStateAction<Set<string>>>,
      startersSetter: React.Dispatch<React.SetStateAction<Set<string>>>,
    ) =>
    (id: string, value: boolean) => {
      setter((currentSet) => {
        const next = new Set(currentSet);
        if (value) next.add(id);
        else next.delete(id);
        return next;
      });
      if (!value)
        startersSetter((currentSet) => {
          const next = new Set(currentSet);
          next.delete(id);
          return next;
        });
    };
  const toggleStarter =
    (selected: Set<string>, setter: React.Dispatch<React.SetStateAction<Set<string>>>) =>
    (id: string, value: boolean) => {
      if (value && setter === setHomeStarters && homeStarters.size >= 11) {
        setError('Najviše 11 startera po ekipi.');
        return;
      }
      if (value && setter === setAwayStarters && awayStarters.size >= 11) {
        setError('Najviše 11 startera po ekipi.');
        return;
      }
      setter((currentSet) => {
        const next = new Set(currentSet);
        if (value) next.add(id);
        else next.delete(id);
        return next;
      });
      setError('');
    };
  const homeRoster = mergeRoster(homeQuery.data ?? [], current, match.homeClubId);
  const awayRoster = mergeRoster(awayQuery.data ?? [], current, match.awayClubId);
  const disabled = match.status === 'FINISHED' || save.isPending;
  return (
    <Card className="space-y-4 p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-semibold">Postave</h2>
          <p className="text-sm text-text-muted">
            Odaberi igrače u sastavu i označi do 11 startera po ekipi.
          </p>
        </div>
        <Button
          size="sm"
          disabled={disabled || homeQuery.isLoading || awayQuery.isLoading}
          onClick={() => {
            setError('');
            save.mutate();
          }}
        >
          {save.isPending ? 'Spremanje…' : 'Sačuvaj postave'}
        </Button>
      </div>
      {error || save.error ? (
        <p role="alert" className="text-sm text-danger">
          {error || save.error?.message}
        </p>
      ) : null}
      {match.status === 'FINISHED' ? (
        <p className="text-xs text-text-muted">Postava završene utakmice je zaključana.</p>
      ) : null}
      {homeQuery.isLoading || awayQuery.isLoading ? (
        <p className="text-sm text-text-muted">Učitavanje rostera…</p>
      ) : homeQuery.isError || awayQuery.isError ? (
        <p role="alert" className="text-sm text-danger">
          Rosteri nisu učitani.
        </p>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          <TeamRoster
            title={match.homeClub?.name ?? 'Domaćin'}
            players={homeRoster}
            selected={homeSelected}
            starters={homeStarters}
            onSelect={toggleSelected(setHomeSelected, setHomeStarters)}
            onStarter={toggleStarter(homeSelected, setHomeStarters)}
            disabled={disabled}
          />
          <TeamRoster
            title={match.awayClub?.name ?? 'Gost'}
            players={awayRoster}
            selected={awaySelected}
            starters={awayStarters}
            onSelect={toggleSelected(setAwaySelected, setAwayStarters)}
            onStarter={toggleStarter(awaySelected, setAwayStarters)}
            disabled={disabled}
          />
        </div>
      )}
    </Card>
  );
}
function mergeRoster(roster: Player[], lineup: Slot[], clubId: string): Player[] {
  const map = new Map(roster.map((player) => [player.id, player]));
  for (const slot of lineup) {
    if (slot.clubId === clubId && slot.player && !map.has(slot.playerId))
      map.set(slot.playerId, slot.player);
  }
  return [...map.values()].sort(
    (a, b) => (a.number ?? 100) - (b.number ?? 100) || a.lastName.localeCompare(b.lastName),
  );
}
function buildSlots(
  clubId: string,
  roster: Player[],
  selected: Set<string>,
  starters: Set<string>,
  existing: Slot[],
): Omit<Slot, 'player'>[] {
  const players = mergeRoster(roster, existing, clubId);
  const map = new Map(
    existing.filter((slot) => slot.clubId === clubId).map((slot) => [slot.playerId, slot]),
  );
  return [...selected]
    .map((playerId) => {
      const prev = map.get(playerId);
      const index = [...selected].indexOf(playerId);
      return {
        playerId,
        clubId,
        isStarter: starters.has(playerId),
        positionX: prev?.positionX ?? (starters.has(playerId) ? 20 + (index % 5) * 15 : 0),
        positionY:
          prev?.positionY ?? (starters.has(playerId) ? 20 + Math.floor(index / 5) * 35 : 0),
      };
    })
    .filter((slot) => players.some((player) => player.id === slot.playerId));
}
