'use client';

import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Button } from '../../../components/ui/button';
import { Card } from '../../../components/ui/card';
import type { ContactMessage } from '../../../lib/communications-admin-model';
import { Alert, api, date, errorText, Pager, type PageData } from './communications-shared';

export function ContactTab() {
  const client = useQueryClient();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [unread, setUnread] = useState(false);
  const [selected, setSelected] = useState<ContactMessage | null>(null);
  const params = new URLSearchParams({ page: String(page), limit: '20' });
  if (search.trim()) params.set('search', search.trim());
  if (unread) params.set('unreadOnly', 'true');
  const query = useQuery({
    queryKey: ['contact', page, search, unread],
    queryFn: () => api<PageData<ContactMessage>>(`/contact?${params}`),
  });
  const markRead = useMutation({
    mutationFn: (id: string) => api(`/contact/${id}/read`, { method: 'PATCH' }),
    onSuccess: async () => client.invalidateQueries({ queryKey: ['contact'] }),
  });
  const markAll = useMutation({
    mutationFn: () => api('/contact/read-all', { method: 'PATCH' }),
    onSuccess: async () => client.invalidateQueries({ queryKey: ['contact'] }),
  });
  const remove = useMutation({
    mutationFn: (id: string) => api(`/contact/${id}`, { method: 'DELETE' }),
    onSuccess: async () => {
      setSelected(null);
      await client.invalidateQueries({ queryKey: ['contact'] });
    },
  });
  const open = (row: ContactMessage) => {
    setSelected(row);
    if (!row.isRead) {
      setSelected({ ...row, isRead: true });
      markRead.mutate(row.id);
    }
  };
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <input
          type="search"
          aria-label="Pretraži kontakt poruke"
          value={search}
          onChange={(event) => {
            setSearch(event.target.value);
            setPage(1);
          }}
          placeholder="Pretraži ime, email, naslov ili poruku"
          className="min-h-10 min-w-[240px] flex-1 rounded-xl border border-[var(--border-subtle)] bg-surface-deep px-3 text-sm"
        />
        <Button
          size="sm"
          variant={unread ? 'default' : 'outline'}
          aria-pressed={unread}
          onClick={() => {
            setUnread((value) => !value);
            setPage(1);
          }}
        >
          Samo nepročitane
        </Button>
        <Button
          size="sm"
          variant="outline"
          disabled={markAll.isPending || query.isFetching}
          onClick={() => markAll.mutate()}
        >
          Označi sve pročitanim
        </Button>
        <Button
          size="sm"
          variant="outline"
          disabled={query.isFetching}
          onClick={() => void query.refetch()}
        >
          Osvježi
        </Button>
      </div>
      {markRead.error || markAll.error || remove.error ? (
        <Alert>
          {errorText(markRead.error || markAll.error || remove.error, 'Akcija nije uspjela.')}
        </Alert>
      ) : null}
      {query.isLoading ? (
        <p aria-busy="true" className="p-8 text-center text-sm text-text-muted">
          Učitavanje poruka…
        </p>
      ) : query.error ? (
        <Alert>
          {errorText(query.error, 'Poruke nisu učitane.')}{' '}
          <button className="underline" onClick={() => void query.refetch()}>
            Pokušaj ponovo
          </button>
        </Alert>
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead className="bg-surface/50 text-xs text-text-muted">
                <tr>
                  <th className="p-3">Ime</th>
                  <th className="p-3">Email</th>
                  <th className="p-3">Naslov</th>
                  <th className="p-3">Status</th>
                  <th className="p-3">Datum</th>
                  <th className="p-3 text-right">Akcije</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {(query.data?.data ?? []).map((row) => (
                  <tr key={row.id}>
                    <td className="p-3 font-medium">{row.name}</td>
                    <td className="p-3">{row.email}</td>
                    <td className="max-w-[220px] truncate p-3">{row.subject || '—'}</td>
                    <td className="p-3">
                      <span
                        className={`rounded-full px-2 py-1 text-xs ${row.isRead ? 'bg-emerald-500/15 text-emerald-500' : 'bg-amber-500/15 text-amber-500'}`}
                      >
                        {row.isRead ? 'Pročitano' : 'Novo'}
                      </span>
                    </td>
                    <td className="p-3">{date(row.createdAt)}</td>
                    <td className="p-3 text-right">
                      <div className="flex justify-end gap-2">
                        <Button size="sm" variant="outline" onClick={() => open(row)}>
                          Otvori
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          disabled={remove.isPending}
                          onClick={() => {
                            if (window.confirm(`Obrisati poruku od ${row.name}?`))
                              remove.mutate(row.id);
                          }}
                        >
                          Obriši
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
                {!query.data?.data?.length ? (
                  <tr>
                    <td colSpan={6} className="p-8 text-center text-text-muted">
                      Nema poruka.
                    </td>
                  </tr>
                ) : null}
              </tbody>
            </table>
          </div>
          <Pager meta={query.data?.meta} onChange={setPage} disabled={query.isFetching} />
        </Card>
      )}
      {selected ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-3">
          <button
            type="button"
            aria-label="Zatvori poruku"
            className="absolute inset-0 h-full w-full cursor-default"
            onClick={() => setSelected(null)}
          />
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="contact-message-title"
            className="relative z-10 max-h-[90dvh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-[var(--border-subtle)] bg-background p-5"
          >
            <header className="flex items-start justify-between gap-4">
              <div>
                <h2 id="contact-message-title" className="font-display text-xl font-semibold">
                  {selected.subject || 'Kontakt poruka'}
                </h2>
                <p className="mt-1 text-sm text-text-muted">
                  {selected.name} ·{' '}
                  <a className="underline" href={`mailto:${selected.email}`}>
                    {selected.email}
                  </a>
                </p>
              </div>
              <Button size="sm" variant="ghost" onClick={() => setSelected(null)}>
                Zatvori
              </Button>
            </header>
            <p className="mt-2 text-xs text-text-muted">{date(selected.createdAt)}</p>
            <p className="mt-4 whitespace-pre-wrap rounded-xl bg-surface p-4 text-sm">
              {selected.message}
            </p>
            {!selected.isRead ? (
              <Button
                className="mt-4"
                disabled={markRead.isPending}
                onClick={() => {
                  markRead.mutate(selected.id);
                  setSelected({ ...selected, isRead: true });
                }}
              >
                Označi kao pročitano
              </Button>
            ) : null}
          </section>
        </div>
      ) : null}
    </div>
  );
}
