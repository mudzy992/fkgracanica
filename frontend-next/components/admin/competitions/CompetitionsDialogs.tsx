'use client';

import { useState } from 'react';
import { Button } from '../../../components/ui/button';
import {
  isValidFixture,
  isValidRoundNumber,
  isValidSeasonYears,
  normalizeParticipantIds,
  toMatchIso,
  type CalendarSeason,
  type ClubOption,
  type CompetitionRecord,
  type MatchForm,
  type SeasonEdition,
} from '../../../lib/competition-admin-model';
import { Dialog, type MatchRecord, type Round } from './competitions-shared';

export function EntityDialog({
  title,
  initial,
  pending,
  onClose,
  onSave,
}: {
  title: string;
  initial: CompetitionRecord | null;
  pending: boolean;
  onClose: () => void;
  onSave: (body: { id?: string; name: string; isLeague: boolean }) => void;
}) {
  const [name, setName] = useState(initial?.name ?? '');
  const [isLeague, setLeague] = useState(initial?.isLeague ?? false);
  return (
    <Dialog title={title} close={onClose}>
      <form
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          onSave({ id: initial?.id, name: name.trim(), isLeague });
        }}
      >
        <label className="block text-sm">
          Naziv
          <input
            required
            minLength={2}
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="mt-1 min-h-10 w-full rounded-xl border border-[var(--border-subtle)] bg-surface-deep px-3"
          />
        </label>
        <label className="flex items-center gap-3 rounded-xl border border-[var(--border-subtle)] p-3">
          <input type="checkbox" checked={isLeague} onChange={(e) => setLeague(e.target.checked)} />
          Liga
        </label>
        <Button type="submit" disabled={pending || name.trim().length < 2}>
          {pending ? 'Spremanje…' : 'Sačuvaj'}
        </Button>
      </form>
    </Dialog>
  );
}
export function SeasonDialog({
  initial,
  pending,
  onClose,
  onSave,
}: {
  initial: CalendarSeason | null;
  pending: boolean;
  onClose: () => void;
  onSave: (body: {
    id?: string;
    name: string;
    yearStart: number;
    yearEnd: number;
    isActive: boolean;
  }) => void;
}) {
  const [name, setName] = useState(initial?.name ?? '');
  const [start, setStart] = useState(String(initial?.yearStart ?? new Date().getFullYear()));
  const [end, setEnd] = useState(String(initial?.yearEnd ?? new Date().getFullYear() + 1));
  const [active, setActive] = useState(initial?.isActive ?? true);
  const valid = isValidSeasonYears(start, end);
  return (
    <Dialog title={initial ? 'Uredi sezonu' : 'Nova sezona'} close={onClose}>
      <form
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          onSave({
            id: initial?.id,
            name: name.trim(),
            yearStart: Number(start),
            yearEnd: Number(end),
            isActive: active,
          });
        }}
      >
        <label className="block text-sm">
          Naziv
          <input
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="mt-1 min-h-10 w-full rounded-xl border border-[var(--border-subtle)] bg-surface-deep px-3"
          />
        </label>
        <div className="grid grid-cols-2 gap-3">
          <label className="text-sm">
            Početna godina
            <input
              type="number"
              value={start}
              onChange={(e) => setStart(e.target.value)}
              className="mt-1 min-h-10 w-full rounded-xl border border-[var(--border-subtle)] bg-surface-deep px-3"
            />
          </label>
          <label className="text-sm">
            Završna godina
            <input
              type="number"
              value={end}
              onChange={(e) => setEnd(e.target.value)}
              className="mt-1 min-h-10 w-full rounded-xl border border-[var(--border-subtle)] bg-surface-deep px-3"
            />
          </label>
        </div>
        {!valid && (
          <p role="alert" className="text-sm text-danger">
            Unesite ispravan period (1800–2200) i početnu godinu prije završne.
          </p>
        )}
        <label className="flex items-center gap-3">
          <input type="checkbox" checked={active} onChange={(e) => setActive(e.target.checked)} />
          Aktivna sezona
        </label>
        <Button type="submit" disabled={pending || !name.trim() || !valid}>
          Sačuvaj
        </Button>
      </form>
    </Dialog>
  );
}
export function EditionDialog({
  initial,
  catalog,
  clubs,
  pending,
  onClose,
  onSave,
}: {
  initial: SeasonEdition | null;
  catalog: CompetitionRecord[];
  clubs: ClubOption[];
  pending: boolean;
  onClose: () => void;
  onSave: (body: {
    id?: string;
    competitionId?: string;
    name?: string;
    isLeague?: boolean;
    clubIds: string[];
  }) => void;
}) {
  const [competitionId, setCompetitionId] = useState(
    initial?.competitionId ?? catalog[0]?.id ?? '',
  );
  const [name, setName] = useState('');
  const [league, setLeague] = useState(false);
  const [clubIds, setClubIds] = useState(() =>
    normalizeParticipantIds(initial?.participants?.map((p) => p.clubId) ?? clubs.map((c) => c.id)),
  );
  const toggle = (id: string) =>
    setClubIds((current) =>
      current.includes(id) ? current.filter((x) => x !== id) : [...current, id],
    );
  return (
    <Dialog title={initial ? 'Uredi učesnike' : 'Dodaj takmičenje u sezonu'} close={onClose}>
      <form
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          onSave({
            id: initial?.id,
            competitionId: initial ? undefined : competitionId,
            name: !initial && name.trim() ? name.trim() : undefined,
            isLeague: league,
            clubIds,
          });
        }}
      >
        {!initial && (
          <>
            <label className="block text-sm">
              Katalog
              <select
                value={competitionId}
                onChange={(e) => setCompetitionId(e.target.value)}
                className="mt-1 min-h-10 w-full rounded-xl border border-[var(--border-subtle)] bg-surface-deep px-3"
              >
                {catalog.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="block text-sm">
              Ili napravi novo
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="mt-1 min-h-10 w-full rounded-xl border border-[var(--border-subtle)] bg-surface-deep px-3"
              />
            </label>
            {name.trim() && (
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={league}
                  onChange={(e) => setLeague(e.target.checked)}
                />
                Liga
              </label>
            )}
          </>
        )}
        <div>
          <p className="mb-2 text-sm font-medium">Učesnici ({clubIds.length})</p>
          <div className="max-h-56 space-y-1 overflow-y-auto rounded-xl border border-[var(--border-subtle)] p-3">
            {clubs.map((c) => (
              <label key={c.id} className="flex items-center gap-2 py-1 text-sm">
                <input
                  type="checkbox"
                  checked={clubIds.includes(c.id)}
                  onChange={() => toggle(c.id)}
                />
                {c.name}
                {c.isOwnClub ? ' · naš klub' : ''}
              </label>
            ))}
          </div>
        </div>
        <Button type="submit" disabled={pending || (!initial && !name.trim() && !competitionId)}>
          {pending ? 'Spremanje…' : 'Sačuvaj'}
        </Button>
      </form>
    </Dialog>
  );
}
export function RoundDialog({
  initial,
  pending,
  onClose,
  onSave,
}: {
  initial: Round | null;
  pending: boolean;
  onClose: () => void;
  onSave: (body: {
    id?: string;
    number: number;
    name?: string;
    startsAt?: string;
    endsAt?: string;
  }) => void;
}) {
  const [number, setNumber] = useState(String(initial?.number ?? 1));
  const [name, setName] = useState(initial?.name ?? '');
  const [start, setStart] = useState(initial?.startsAt?.slice(0, 10) ?? '');
  const [end, setEnd] = useState(initial?.endsAt?.slice(0, 10) ?? '');
  const valid = isValidRoundNumber(number) && (!start || !end || start <= end);
  return (
    <Dialog title={initial ? 'Uredi kolo' : 'Novo kolo'} close={onClose}>
      <form
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          onSave({
            id: initial?.id,
            number: Number(number),
            name: name.trim() || undefined,
            startsAt: start || undefined,
            endsAt: end || undefined,
          });
        }}
      >
        <label className="block text-sm">
          Broj
          <input
            type="number"
            min={1}
            value={number}
            onChange={(e) => setNumber(e.target.value)}
            className="mt-1 min-h-10 w-full rounded-xl border border-[var(--border-subtle)] bg-surface-deep px-3"
          />
        </label>
        <label className="block text-sm">
          Naziv (opcionalno)
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="mt-1 min-h-10 w-full rounded-xl border border-[var(--border-subtle)] bg-surface-deep px-3"
          />
        </label>
        <div className="grid grid-cols-2 gap-3">
          <label className="text-sm">
            Početak
            <input
              type="date"
              value={start}
              onChange={(e) => setStart(e.target.value)}
              className="mt-1 min-h-10 w-full rounded-xl border border-[var(--border-subtle)] bg-surface-deep px-3"
            />
          </label>
          <label className="text-sm">
            Kraj
            <input
              type="date"
              value={end}
              onChange={(e) => setEnd(e.target.value)}
              className="mt-1 min-h-10 w-full rounded-xl border border-[var(--border-subtle)] bg-surface-deep px-3"
            />
          </label>
        </div>
        <Button type="submit" disabled={pending || !valid}>
          Sačuvaj
        </Button>
      </form>
    </Dialog>
  );
}
export function MatchDialog({
  initial,
  clubs,
  pending,
  onClose,
  onSave,
}: {
  initial: MatchRecord | null;
  clubs: ClubOption[];
  pending: boolean;
  onClose: () => void;
  onSave: (body: {
    id?: string;
    homeClubId: string;
    awayClubId: string;
    venue: string;
    scheduledAt: string;
    homeScore: number;
    awayScore: number;
    status: string;
  }) => void;
}) {
  const toLocal = (value?: string) => (value ? new Date(value).toISOString().slice(0, 16) : '');
  const [home, setHome] = useState(initial?.homeClubId ?? '');
  const [away, setAway] = useState(initial?.awayClubId ?? '');
  const [venue, setVenue] = useState(initial?.venue ?? '');
  const [date, setDate] = useState(
    toLocal(initial?.scheduledAt) || new Date(Date.now() + 86400000).toISOString().slice(0, 16),
  );
  const [hs, setHs] = useState(String(initial?.homeScore ?? 0));
  const [as, setAs] = useState(String(initial?.awayScore ?? 0));
  const [status, setStatus] = useState(initial?.status ?? 'SCHEDULED');
  const form: MatchForm = {
    homeClubId: home,
    awayClubId: away,
    venue,
    scheduledAt: date,
    homeScore: hs,
    awayScore: as,
    status,
  };
  const valid =
    isValidFixture(form) && (!initial || initial.status === 'SCHEDULED' || status === 'FINISHED');
  return (
    <Dialog title={initial ? 'Uredi utakmicu' : 'Nova utakmica'} close={onClose}>
      <form
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          const iso = toMatchIso(date);
          if (iso)
            onSave({
              id: initial?.id,
              homeClubId: home,
              awayClubId: away,
              venue,
              scheduledAt: iso,
              homeScore: Number(hs),
              awayScore: Number(as),
              status,
            });
        }}
      >
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="text-sm">
            Domaćin
            <select
              value={home}
              onChange={(e) => setHome(e.target.value)}
              className="mt-1 min-h-10 w-full rounded-xl border border-[var(--border-subtle)] bg-surface-deep px-3"
            >
              <option value="">Odaberi klub</option>
              {clubs.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>
          <label className="text-sm">
            Gost
            <select
              value={away}
              onChange={(e) => setAway(e.target.value)}
              className="mt-1 min-h-10 w-full rounded-xl border border-[var(--border-subtle)] bg-surface-deep px-3"
            >
              <option value="">Odaberi klub</option>
              {clubs.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>
        </div>
        <label className="block text-sm">
          Stadion / lokacija
          <input
            value={venue}
            onChange={(e) => setVenue(e.target.value)}
            className="mt-1 min-h-10 w-full rounded-xl border border-[var(--border-subtle)] bg-surface-deep px-3"
          />
        </label>
        <label className="block text-sm">
          Datum i vrijeme
          <input
            type="datetime-local"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="mt-1 min-h-10 w-full rounded-xl border border-[var(--border-subtle)] bg-surface-deep px-3"
          />
        </label>
        {initial && (
          <label className="block text-sm">
            Status
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className="mt-1 min-h-10 w-full rounded-xl border border-[var(--border-subtle)] bg-surface-deep px-3"
            >
              <option value="SCHEDULED">Zakazana</option>
              <option value="FINISHED">Završena</option>
            </select>
          </label>
        )}
        {status === 'FINISHED' && (
          <div className="grid grid-cols-2 gap-3">
            <label className="text-sm">
              Golovi domaćina
              <input
                type="number"
                min={0}
                value={hs}
                onChange={(e) => setHs(e.target.value)}
                className="mt-1 min-h-10 w-full rounded-xl border border-[var(--border-subtle)] bg-surface-deep px-3"
              />
            </label>
            <label className="text-sm">
              Golovi gosta
              <input
                type="number"
                min={0}
                value={as}
                onChange={(e) => setAs(e.target.value)}
                className="mt-1 min-h-10 w-full rounded-xl border border-[var(--border-subtle)] bg-surface-deep px-3"
              />
            </label>
          </div>
        )}
        {initial && initial.status !== 'SCHEDULED' && initial.status !== 'FINISHED' ? (
          <p className="text-xs text-text-muted">
            Utakmica u live statusu ne može se uređivati ovim obrascem.
          </p>
        ) : null}
        <Button type="submit" disabled={pending || !valid}>
          Sačuvaj
        </Button>
      </form>
    </Dialog>
  );
}
