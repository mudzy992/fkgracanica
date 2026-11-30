'use client';

import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Button } from '../../../components/ui/button';
import { Card } from '../../../components/ui/card';
import {
  flattenCmsMenu,
  pageHref,
  type CmsMenuItem,
  type CmsPage,
} from '../../../lib/cms-admin-model';
import { Alert, api, err } from './cms-shared';

export function MenuPanel() {
  const client = useQueryClient();
  const menu = useQuery({
    queryKey: ['cms', 'menus', 'main'],
    queryFn: () => api<{ id: string; key: string; items: CmsMenuItem[] }>('/cms/menus/main'),
  });
  const pages = useQuery({
    queryKey: ['cms', 'pages', 'admin'],
    queryFn: () => api<CmsPage[]>('/cms/pages?admin=1'),
  });
  const [items, setItems] = useState<CmsMenuItem[]>([]);
  const save = useMutation({
    mutationFn: () =>
      api(`/cms/menus/main`, {
        method: 'PUT',
        body: JSON.stringify({
          items: flattenCmsMenu(items).map((item, index) => ({
            id: item.id,
            label: item.label,
            sortOrder: index,
            pageId: item.pageId ?? null,
            path: item.path ?? null,
            externalUrl: item.externalUrl ?? null,
            parentId: item.parentId ?? null,
            enabled: item.enabled !== false,
          })),
        }),
      }),
    onSuccess: async (result) => {
      client.setQueryData(['cms', 'menus', 'main'], result);
      await client.invalidateQueries({ queryKey: ['cms', 'menus'] });
    },
  });
  useEffect(() => {
    if (menu.data?.items) setItems(flattenCmsMenu(menu.data.items));
  }, [menu.data]);
  const patch = (index: number, update: Partial<CmsMenuItem>) =>
    setItems((current) => current.map((item, i) => (i === index ? { ...item, ...update } : item)));
  const move = (index: number, delta: number) =>
    setItems((current) => {
      const next = [...current];
      const target = index + delta;
      if (target < 0 || target >= next.length) return current;
      [next[index], next[target]] = [next[target], next[index]];
      return next.map((item, i) => ({ ...item, sortOrder: i }));
    });
  const add = () =>
    setItems((current) => [
      ...current,
      {
        label: 'Nova stavka',
        sortOrder: current.length,
        path: '/p/',
        isSystem: false,
        enabled: true,
      },
    ]);
  return (
    <section className="space-y-4">
      <header>
        <h2 className="text-lg font-semibold">Glavni meni</h2>
        <p className="text-sm text-text-muted">
          Sistemske stavke se ne mogu brisati; možete ih isključiti ili promijeniti redoslijed.
        </p>
      </header>
      {menu.error || pages.error ? (
        <Alert>{err(menu.error || pages.error, 'Meni nije učitan.')}</Alert>
      ) : null}
      {menu.isLoading ? (
        <p aria-busy="true" className="p-8 text-center text-sm text-text-muted">
          Učitavanje menija…
        </p>
      ) : (
        <div className="space-y-3">
          {items.map((item, index) => (
            <Card
              key={item.id ?? `new-${index}`}
              className={`space-y-3 p-4 ${item.enabled === false ? 'opacity-60' : ''}`}
            >
              <div className="flex items-center gap-2">
                <span className="text-xs text-text-muted">{index + 1}</span>
                <strong className="text-sm">
                  {item.isSystem ? 'Sistemska stavka' : 'Prilagođena stavka'}
                </strong>
                <label className="ml-auto flex items-center gap-2 text-xs">
                  <input
                    type="checkbox"
                    checked={item.enabled !== false}
                    onChange={(event) => patch(index, { enabled: event.target.checked })}
                  />
                  Aktivna
                </label>
                <Button
                  size="sm"
                  variant="ghost"
                  disabled={index === 0}
                  onClick={() => move(index, -1)}
                  aria-label="Pomjeri gore"
                >
                  ↑
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  disabled={index === items.length - 1}
                  onClick={() => move(index, 1)}
                  aria-label="Pomjeri dolje"
                >
                  ↓
                </Button>
              </div>
              {item.isSystem ? (
                <div>
                  <p className="font-medium">{item.label}</p>
                  <p className="text-xs text-text-muted">{item.path || item.page?.slug || '/'}</p>
                </div>
              ) : (
                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="text-sm">
                    Naziv
                    <input
                      value={item.label}
                      onChange={(event) => patch(index, { label: event.target.value })}
                      className="mt-1 min-h-10 w-full rounded-xl border border-[var(--border-subtle)] bg-surface-deep px-3"
                    />
                  </label>
                  <label className="text-sm">
                    Putanja
                    <input
                      value={item.path ?? ''}
                      onChange={(event) => patch(index, { path: event.target.value, pageId: null })}
                      placeholder="/p/slug"
                      className="mt-1 min-h-10 w-full rounded-xl border border-[var(--border-subtle)] bg-surface-deep px-3"
                    />
                  </label>
                  <label className="text-sm">
                    CMS stranica
                    <select
                      value={item.pageId ?? ''}
                      onChange={(event) => {
                        const pageId = event.target.value || null;
                        const page = pages.data?.find((row) => row.id === pageId);
                        patch(index, { pageId, path: page ? pageHref(page) : item.path });
                      }}
                      className="mt-1 min-h-10 w-full rounded-xl border border-[var(--border-subtle)] bg-surface-deep px-3"
                    >
                      <option value="">Nije vezana</option>
                      {(pages.data ?? []).map((page) => (
                        <option key={page.id} value={page.id}>
                          {page.title}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="text-sm">
                    Vanjski URL
                    <input
                      type="url"
                      value={item.externalUrl ?? ''}
                      onChange={(event) =>
                        patch(index, { externalUrl: event.target.value || null })
                      }
                      placeholder="https://…"
                      className="mt-1 min-h-10 w-full rounded-xl border border-[var(--border-subtle)] bg-surface-deep px-3"
                    />
                  </label>
                  <div className="sm:col-span-2">
                    <Button
                      size="sm"
                      variant="ghost"
                      className="text-danger"
                      onClick={() => setItems((current) => current.filter((_, i) => i !== index))}
                    >
                      Ukloni stavku
                    </Button>
                  </div>
                </div>
              )}
            </Card>
          ))}
          <div className="flex flex-wrap gap-2">
            <Button size="sm" variant="outline" onClick={add}>
              + Prilagođena stavka
            </Button>
            <Button
              size="sm"
              disabled={save.isPending || menu.isLoading}
              onClick={() => save.mutate()}
            >
              {save.isPending ? 'Spremanje…' : 'Sačuvaj meni'}
            </Button>
          </div>
          {save.error ? <Alert>{err(save.error, 'Meni nije sačuvan.')}</Alert> : null}
          {save.isSuccess ? (
            <p role="status" className="text-sm text-emerald-500">
              Meni je sačuvan.
            </p>
          ) : null}
        </div>
      )}
    </section>
  );
}
