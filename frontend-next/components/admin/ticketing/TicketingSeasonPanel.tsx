'use client';

import { useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { Button } from '../../../components/ui/button';
import { Card } from '../../../components/ui/card';
import { ticketStatusLabel, type SeasonPass } from '../../../lib/ticketing-admin-model';
import { Alert, api, dateTime, errorMessage } from './ticketing-shared';

export function SeasonPanel() {
  const query = useQuery({
    queryKey: ['ticketing', 'season-pass', 'admin'],
    queryFn: () => api<SeasonPass[]>('/ticketing/season-pass/admin'),
  });
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const issue = useMutation({
    mutationFn: () =>
      api('/ticketing/season-pass/admin/issue', {
        method: 'POST',
        body: JSON.stringify({ email: email.trim() }),
      }),
    onSuccess: async () => {
      setEmail('');
      setError('');
      await query.refetch();
    },
    onError: (cause) =>
      setError(errorMessage(cause, 'Izdavanje nije uspjelo. Provjerite email i kapacitet.')),
  });
  return (
    <div className="space-y-4">
      <Card className="p-4">
        <h2 className="font-semibold">Izdaj sezonsku kartu</h2>
        <p className="mt-1 text-xs text-text-muted">
          Karta se izdaje postojećem korisniku i odmah aktivira nakon provjere kapaciteta.
        </p>
        <form
          className="mt-3 flex flex-wrap gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            if (email.trim()) issue.mutate();
          }}
        >
          <input
            type="email"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            aria-label="Email korisnika"
            placeholder="ime@primjer.ba"
            className="min-h-10 min-w-[240px] flex-1 rounded-xl border border-[var(--border-subtle)] bg-surface-deep px-3"
          />
          <Button disabled={issue.isPending || !email.trim()}>
            {issue.isPending ? 'Izdavanje…' : 'Izdaj'}
          </Button>
        </form>
        {error ? (
          <div className="mt-3">
            <Alert>{error}</Alert>
          </div>
        ) : null}
      </Card>
      {query.isLoading ? (
        <p aria-busy="true" className="p-8 text-center text-text-muted">
          Učitavanje sezonskih karata…
        </p>
      ) : query.error ? (
        <Alert>{errorMessage(query.error, 'Sezonske karte nisu učitane.')}</Alert>
      ) : (
        <Card className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead className="bg-surface/50 text-xs text-text-muted">
              <tr>
                <th className="p-3">Korisnik</th>
                <th className="p-3">Sezona</th>
                <th className="p-3">Status</th>
                <th className="p-3">Cijena</th>
                <th className="p-3">Datum</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {(query.data ?? []).map((pass) => (
                <tr key={pass.id}>
                  <td className="p-3">{pass.user.email}</td>
                  <td className="p-3">{pass.season.name}</td>
                  <td className="p-3">{ticketStatusLabel(pass.status)}</td>
                  <td className="p-3">{String(pass.price)} KM</td>
                  <td className="p-3">{dateTime(pass.createdAt)}</td>
                </tr>
              ))}
              {!query.data?.length ? (
                <tr>
                  <td colSpan={5} className="p-8 text-center text-text-muted">
                    Nema sezonskih karata.
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </Card>
      )}
    </div>
  );
}
