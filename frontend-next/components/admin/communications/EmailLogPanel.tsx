'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Button } from '../../ui/button';
import { Card } from '../../ui/card';
import { Alert, api, date, errorText, Pager, type PageData } from './communications-shared';

type FailedEmailRow = {
  id: string;
  to: string;
  subject: string;
  error?: string | null;
  context?: string | null;
  createdAt: string;
};

/**
 * EmailLogPanel — consumes existing GET /email-log?page=...&limit=20.
 * Backend requires settings.read; parent must mount only when settings.read is present.
 */
export function EmailLogPanel() {
  const [page, setPage] = useState(1);
  const query = useQuery({
    queryKey: ['admin', 'email-log', page],
    queryFn: () => api<PageData<FailedEmailRow>>(`/email-log?page=${page}&limit=20`),
  });

  const rows = query.data?.data ?? [];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-text-muted">
          Pregled neuspjelih odlaznih email poruka iz sistemskog dnevnika.
        </p>
        <Button
          size="sm"
          variant="outline"
          onClick={() => void query.refetch()}
          disabled={query.isFetching}
        >
          {query.isFetching ? 'Učitavanje…' : 'Osvježi'}
        </Button>
      </div>

      {query.isError ? (
        <Alert>{errorText(query.error, 'Greška pri učitavanju evidencije neuspjelih emailova.')}</Alert>
      ) : query.isLoading ? (
        <p aria-busy="true" className="p-6 text-sm text-text-muted">
          Učitavanje evidencije…
        </p>
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead className="bg-surface/50 text-xs text-text-muted">
                <tr>
                  <th scope="col" className="p-3">Primatelj</th>
                  <th scope="col" className="p-3">Naslov</th>
                  <th scope="col" className="p-3">Greška</th>
                  <th scope="col" className="p-3">Vrijeme</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {rows.length > 0 ? (
                  rows.map((item) => (
                    <tr key={item.id}>
                      <td className="p-3 font-medium text-text">{item.to}</td>
                      <td className="p-3 text-text">{item.subject}</td>
                      <td className="max-w-xs truncate p-3 text-xs text-danger" title={item.error ?? ''}>
                        {item.error || 'Nepoznata greška'}
                      </td>
                      <td className="whitespace-nowrap p-3 text-xs text-text-muted">
                        {date(item.createdAt)}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={4} className="p-8 text-center text-text-muted">
                      Nema zabilježenih neuspjelih email poruka.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          <Pager meta={query.data?.meta} onChange={setPage} disabled={query.isFetching} />
        </Card>
      )}
    </div>
  );
}
