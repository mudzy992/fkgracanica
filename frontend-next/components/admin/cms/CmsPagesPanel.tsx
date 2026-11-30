'use client';

import Link from 'next/link';
import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Button } from '../../../components/ui/button';
import { Card } from '../../../components/ui/card';
import { canDeleteCmsPage, validCmsSlug, type CmsPage } from '../../../lib/cms-admin-model';
import { Alert, api, err, Modal } from './cms-shared';

export function PagesPanel() {
  const client = useQueryClient();
  const [createOpen, setCreateOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [slug, setSlug] = useState('');
  const [error, setError] = useState('');
  const pages = useQuery({
    queryKey: ['cms', 'pages', 'admin'],
    queryFn: () => api<CmsPage[]>('/cms/pages?admin=1'),
  });
  const create = useMutation({
    mutationFn: () =>
      api<CmsPage>('/cms/pages', {
        method: 'POST',
        body: JSON.stringify({ title: title.trim(), slug: slug.trim(), status: 'DRAFT' }),
      }),
    onSuccess: async () => {
      setTitle('');
      setSlug('');
      setError('');
      setCreateOpen(false);
      await client.invalidateQueries({ queryKey: ['cms', 'pages'] });
    },
  });
  const remove = useMutation({
    mutationFn: (id: string) => api(`/cms/pages/${id}`, { method: 'DELETE' }),
    onSuccess: async () => client.invalidateQueries({ queryKey: ['cms', 'pages'] }),
  });
  const submit = () => {
    if (!title.trim() || !validCmsSlug(slug)) {
      setError('Unesite naslov i slug (mala slova, brojevi i crtice).');
      return;
    }
    setError('');
    create.mutate();
  };
  return (
    <section className="space-y-4">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold">Stranice</h2>
          <p className="text-sm text-text-muted">
            Upravljajte stranicama, statusom i widget sekcijama.
          </p>
        </div>
        <div className="flex gap-2">
          <Button
            size="sm"
            variant="outline"
            disabled={pages.isFetching}
            onClick={() => void pages.refetch()}
          >
            Osvježi
          </Button>
          <Button
            size="sm"
            onClick={() => {
              setTitle('');
              setSlug('');
              setError('');
              setCreateOpen(true);
            }}
          >
            + Nova stranica
          </Button>
        </div>
      </header>
      {pages.error ? <Alert>{err(pages.error, 'CMS stranice nisu učitane.')}</Alert> : null}
      {remove.error ? <Alert>{err(remove.error, 'Stranica nije obrisana.')}</Alert> : null}
      {pages.isLoading ? (
        <p aria-busy="true" className="p-8 text-center text-sm text-text-muted">
          Učitavanje stranica…
        </p>
      ) : !pages.error ? (
        <Card className="overflow-x-auto">
          <table className="w-full min-w-[700px] text-left text-sm">
            <thead className="bg-surface/50 text-xs text-text-muted">
              <tr>
                <th className="p-3">Naslov</th>
                <th className="p-3">Slug</th>
                <th className="p-3">Status</th>
                <th className="p-3">Sekcije</th>
                <th className="p-3 text-right">Akcije</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {(pages.data ?? []).map((page) => (
                <tr key={page.id}>
                  <td className="p-3 font-medium">
                    {page.title}
                    {page.isSystem ? (
                      <span className="ml-2 rounded-full bg-primary/10 px-2 py-1 text-[10px] text-primary">
                        Sistemska
                      </span>
                    ) : null}
                  </td>
                  <td className="p-3 font-mono text-xs">{page.slug}</td>
                  <td className="p-3">{page.status === 'PUBLISHED' ? 'Objavljeno' : 'Nacrt'}</td>
                  <td className="p-3">{page.sections?.length ?? 0}</td>
                  <td className="p-3">
                    <div className="flex justify-end gap-2">
                      <Link
                        href={`/admin/cms/pages/${page.id}`}
                        className="inline-flex min-h-9 items-center rounded-xl border border-[var(--border-subtle)] px-3 text-xs hover:bg-surface-deep"
                      >
                        Uredi layout
                      </Link>
                      {canDeleteCmsPage(page) ? (
                        <Button
                          size="sm"
                          variant="ghost"
                          disabled={remove.isPending}
                          onClick={() => {
                            if (window.confirm(`Obrisati nacrt „${page.title}”?`))
                              remove.mutate(page.id);
                          }}
                        >
                          Obriši
                        </Button>
                      ) : null}
                    </div>
                  </td>
                </tr>
              ))}
              {!pages.data?.length ? (
                <tr>
                  <td colSpan={5} className="p-8 text-center text-text-muted">
                    Nema CMS stranica.
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </Card>
      ) : null}
      {createOpen ? (
        <Modal title="Kreiraj CMS stranicu" onClose={() => setCreateOpen(false)}>
          <form
            className="space-y-4"
            onSubmit={(event) => {
              event.preventDefault();
              submit();
            }}
          >
            <label className="block text-sm">
              Naslov
              <input
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                required
                maxLength={160}
                className="mt-1 min-h-10 w-full rounded-xl border border-[var(--border-subtle)] bg-surface-deep px-3"
              />
            </label>
            <label className="block text-sm">
              Slug
              <input
                value={slug}
                onChange={(event) => setSlug(event.target.value)}
                required
                pattern="[a-z0-9]+(?:-[a-z0-9]+)*"
                placeholder="npr. o-klubu"
                className="mt-1 min-h-10 w-full rounded-xl border border-[var(--border-subtle)] bg-surface-deep px-3"
              />
            </label>
            {error || create.error ? (
              <Alert>{error || err(create.error, 'Greška pri kreiranju stranice.')}</Alert>
            ) : null}
            <div className="flex justify-end gap-2">
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => setCreateOpen(false)}
              >
                Odustani
              </Button>
              <Button type="submit" disabled={create.isPending}>
                {create.isPending ? 'Kreiranje…' : 'Kreiraj nacrt'}
              </Button>
            </div>
          </form>
        </Modal>
      ) : null}
    </section>
  );
}
