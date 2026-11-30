'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Button } from '../../../components/ui/button';
import { Card } from '../../../components/ui/card';
import { CmsWidgetFields } from './CmsWidgetFields';
import {
  pageHref,
  parseSectionConfig,
  validCmsSlug,
  type CmsPage,
  type CmsWidget,
} from '../../../lib/cms-admin-model';
import { Alert, api, err, MetaField } from './cms-shared';

export function PageBuilder({ id }: { id: string }) {
  const client = useQueryClient();
  const pages = useQuery({
    queryKey: ['cms', 'pages', 'admin'],
    queryFn: () => api<CmsPage[]>('/cms/pages?admin=1'),
  });
  const pageStub = pages.data?.find((item) => item.id === id);
  const page = useQuery({
    queryKey: ['cms', 'page', id],
    enabled: !!pageStub,
    queryFn: () => api<CmsPage>(`/cms/pages/${encodeURIComponent(pageStub!.slug)}?admin=1`),
  });
  const widgets = useQuery({
    queryKey: ['cms', 'widgets'],
    queryFn: () => api<CmsWidget[]>('/cms/widgets'),
  });
  const [meta, setMeta] = useState({
    title: '',
    slug: '',
    status: 'DRAFT',
    seoTitle: '',
    seoDesc: '',
  });
  const [widget, setWidget] = useState('');
  const [configText, setConfigText] = useState('{}');
  const [sectionError, setSectionError] = useState('');
  useEffect(() => {
    if (page.data)
      setMeta({
        title: page.data.title,
        slug: page.data.slug,
        status: page.data.status,
        seoTitle: page.data.seoTitle ?? '',
        seoDesc: page.data.seoDesc ?? '',
      });
  }, [
    page.data?.id,
    page.data?.title,
    page.data?.slug,
    page.data?.status,
    page.data?.seoTitle,
    page.data?.seoDesc,
  ]);
  const updatePage = useMutation({
    mutationFn: () => api(`/cms/pages/${id}`, { method: 'PATCH', body: JSON.stringify(meta) }),
    onSuccess: async () => {
      await Promise.all([
        client.invalidateQueries({ queryKey: ['cms', 'pages'] }),
        client.invalidateQueries({ queryKey: ['cms', 'page', id] }),
      ]);
    },
  });
  const add = useMutation({
    mutationFn: () =>
      api(`/cms/pages/${id}/sections`, {
        method: 'POST',
        body: JSON.stringify({ widgetType: widget, config: parseSectionConfig(configText) ?? {} }),
      }),
    onSuccess: async () => {
      setWidget('');
      setSectionError('');
      await client.invalidateQueries({ queryKey: ['cms', 'page', id] });
      await client.invalidateQueries({ queryKey: ['cms', 'pages'] });
    },
  });
  const update = useMutation({
    mutationFn: ({ sectionId, body }: { sectionId: string; body: Record<string, unknown> }) =>
      api(`/cms/pages/${id}/sections/${sectionId}`, {
        method: 'PATCH',
        body: JSON.stringify(body),
      }),
    onSuccess: async () => client.invalidateQueries({ queryKey: ['cms', 'page', id] }),
  });
  const remove = useMutation({
    mutationFn: (sectionId: string) =>
      api(`/cms/pages/${id}/sections/${sectionId}`, { method: 'DELETE' }),
    onSuccess: async () => client.invalidateQueries({ queryKey: ['cms', 'page', id] }),
  });
  const reorder = useMutation({
    mutationFn: (ids: string[]) =>
      api(`/cms/pages/${id}/sections/reorder`, { method: 'PATCH', body: JSON.stringify({ ids }) }),
    onSuccess: async () => client.invalidateQueries({ queryKey: ['cms', 'page', id] }),
  });
  const sections = [...(page.data?.sections ?? [])].sort((a, b) => a.sortOrder - b.sortOrder);
  const changeOrder = (index: number, delta: number) => {
    const next = [...sections];
    const target = index + delta;
    if (target < 0 || target >= next.length) return;
    [next[index], next[target]] = [next[target], next[index]];
    reorder.mutate(next.map((item) => item.id));
  };
  if (pages.isLoading || page.isLoading)
    return (
      <p aria-busy="true" className="p-8 text-center text-text-muted">
        Učitavanje CMS stranice…
      </p>
    );
  if (pages.error || page.error || !page.data)
    return <Alert>{err(pages.error || page.error, 'CMS stranica nije pronađena.')}</Alert>;
  const submitSection = () => {
    if (!widget) {
      setSectionError('Izaberite widget.');
      return;
    }
    if (!parseSectionConfig(configText)) {
      setSectionError('Konfiguracija mora biti validan JSON objekat.');
      return;
    }
    setSectionError('');
    add.mutate();
  };
  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <Link href="/admin/cms" className="text-sm text-primary hover:underline">
            ← Nazad na CMS
          </Link>
          <h1 className="mt-2 font-display text-2xl font-bold">
            Uredi stranicu: {page.data.title}
          </h1>
        </div>
        <Link
          href={pageHref(page.data)}
          target="_blank"
          className="inline-flex min-h-10 items-center rounded-xl border border-[var(--border-subtle)] px-3 text-sm"
        >
          Otvori javnu stranicu
        </Link>
      </header>
      <Card className="space-y-4 p-4">
        <h2 className="font-semibold">Meta i objava</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          <MetaField
            label="Naslov"
            value={meta.title}
            onChange={(value) => setMeta((current) => ({ ...current, title: value }))}
          />
          <MetaField
            label="Slug"
            value={meta.slug}
            disabled={page.data.isSystem}
            onChange={(value) => setMeta((current) => ({ ...current, slug: value }))}
          />
          <label className="text-sm">
            Status
            <select
              value={meta.status}
              onChange={(event) =>
                setMeta((current) => ({ ...current, status: event.target.value }))
              }
              className="mt-1 min-h-10 w-full rounded-xl border border-[var(--border-subtle)] bg-surface-deep px-3"
            >
              <option value="DRAFT">Nacrt</option>
              <option value="PUBLISHED">Objavljeno</option>
            </select>
          </label>
          <MetaField
            label="SEO naslov"
            value={meta.seoTitle}
            onChange={(value) => setMeta((current) => ({ ...current, seoTitle: value }))}
          />
          <label className="text-sm sm:col-span-2">
            SEO opis
            <textarea
              rows={2}
              value={meta.seoDesc}
              onChange={(event) =>
                setMeta((current) => ({ ...current, seoDesc: event.target.value }))
              }
              className="mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-surface-deep px-3 py-2"
            />
          </label>
        </div>
        <Button
          size="sm"
          disabled={updatePage.isPending || !meta.title.trim() || !validCmsSlug(meta.slug)}
          onClick={() => updatePage.mutate()}
        >
          {updatePage.isPending ? 'Spremanje…' : 'Sačuvaj meta podatke'}
        </Button>
        {updatePage.error ? (
          <Alert>{err(updatePage.error, 'Meta podaci nisu sačuvani.')}</Alert>
        ) : null}
        {updatePage.isSuccess ? (
          <span className="ml-3 text-sm text-emerald-500">Spremljeno</span>
        ) : null}
      </Card>
      <section className="grid gap-5 lg:grid-cols-[1fr_0.85fr]">
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold">Sekcije ({sections.length})</h2>
            <span className="text-xs text-text-muted">
              Redoslijed i vidljivost se čuvaju na backendu.
            </span>
          </div>
          {!sections.length ? (
            <Card className="p-6 text-sm text-text-muted">
              Stranica nema sekcija. Dodajte widget.
            </Card>
          ) : (
            sections.map((section, index) => (
              <Card key={section.id} className="space-y-3 p-4">
                <div className="flex flex-wrap items-center gap-2">
                  <div className="min-w-0 flex-1">
                    <p className="font-medium">
                      {widgets.data?.find((item) => item.type === section.widgetType)?.label ??
                        section.widgetType}
                    </p>
                    <p className="text-xs text-text-muted">
                      {section.widgetType} · poredak {section.sortOrder + 1}
                    </p>
                  </div>
                  <label className="flex items-center gap-2 text-xs">
                    <input
                      type="checkbox"
                      checked={section.enabled}
                      onChange={(event) =>
                        update.mutate({
                          sectionId: section.id,
                          body: { enabled: event.target.checked },
                        })
                      }
                    />
                    Aktivna
                  </label>
                  <Button
                    size="sm"
                    variant="ghost"
                    disabled={index === 0 || reorder.isPending}
                    onClick={() => changeOrder(index, -1)}
                    aria-label="Pomjeri sekciju gore"
                  >
                    ↑
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    disabled={index === sections.length - 1 || reorder.isPending}
                    onClick={() => changeOrder(index, 1)}
                    aria-label="Pomjeri sekciju dolje"
                  >
                    ↓
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    className="text-danger"
                    disabled={remove.isPending}
                    onClick={() => {
                      if (window.confirm(`Obrisati sekciju ${section.widgetType} i njen sadržaj?`))
                        remove.mutate(section.id);
                    }}
                  >
                    Obriši
                  </Button>
                </div>
                <CmsWidgetFields
                  section={section}
                  pending={update.isPending}
                  onSave={(config) => update.mutate({ sectionId: section.id, body: { config } })}
                />{' '}
              </Card>
            ))
          )}
          {update.error || remove.error || reorder.error ? (
            <Alert>
              {err(update.error || remove.error || reorder.error, 'Akcija sekcije nije uspjela.')}
            </Alert>
          ) : null}
          <Card className="space-y-3 p-4">
            <h3 className="font-semibold">Dodaj widget</h3>
            <div className="grid gap-3 sm:grid-cols-[1fr_1fr_auto]">
              <select
                value={widget}
                onChange={(event) => setWidget(event.target.value)}
                className="min-h-10 rounded-xl border border-[var(--border-subtle)] bg-surface-deep px-3"
              >
                <option value="">Izaberite widget…</option>
                {(widgets.data ?? [])
                  .filter((item) => item.category !== 'global')
                  .map((item) => (
                    <option key={item.type} value={item.type}>
                      {item.label} · {item.category}
                    </option>
                  ))}
              </select>
              <input
                value={configText}
                onChange={(event) => setConfigText(event.target.value)}
                aria-label="JSON konfiguracija novog widgeta"
                className="min-h-10 rounded-xl border border-[var(--border-subtle)] bg-surface-deep px-3 font-mono text-xs"
              />
              <Button size="sm" disabled={add.isPending || !widget} onClick={submitSection}>
                Dodaj
              </Button>
            </div>
            {sectionError || add.error ? (
              <Alert>{sectionError || err(add.error, 'Widget nije dodan.')}</Alert>
            ) : null}
          </Card>
        </div>
        <Card className="h-fit space-y-4 p-4">
          <h2 className="font-semibold">Pregled konfiguracije</h2>
          <p className="text-xs text-text-muted">
            Ovaj administrativni pregled prikazuje redoslijed i JSON sadržaj widgeta; javna stranica
            ostaje renderovana postojećim CMS rendererom.
          </p>
          {sections.map((section) => (
            <article
              key={section.id}
              className="rounded-xl border border-[var(--border-subtle)] p-3"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-medium">
                  {widgets.data?.find((item) => item.type === section.widgetType)?.label ??
                    section.widgetType}
                </h3>
                <span className="text-xs text-text-muted">
                  {section.enabled ? 'Vidljivo' : 'Isključeno'}
                </span>
              </div>
              <pre className="mt-2 max-h-48 overflow-auto whitespace-pre-wrap break-words rounded-lg bg-surface-deep p-3 text-[11px]">
                {JSON.stringify(section.config ?? {}, null, 2)}
              </pre>
            </article>
          ))}
        </Card>
      </section>
    </div>
  );
}
