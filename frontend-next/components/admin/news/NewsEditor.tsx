'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { Button } from '../../../components/ui/button';
import { Card } from '../../../components/ui/card';
import { useAuth } from '../../../lib/auth';
import { hasPermission } from '../../../lib/permissions';
import {
  EMPTY_NEWS_FORM,
  isInvalidChangedNewsVideo,
  newsBodyFromForm,
  newsRecordToForm,
  newsSlug,
  type NewsFormState,
  type NewsRecord,
} from '../../../lib/news-admin-model';
import { sanitizeNewsHtml } from '../../../lib/news-rich-html';
import {
  api,
  CoverPicker,
  Field,
  MultiSelect,
  NEWS_KEY,
  RichContentEditor,
  type Category,
  type Gallery,
  type Match,
  type Player,
} from './NewsEditorFields';

export function NewsEditor({ newsId }: { newsId: string | null }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const canManage = hasPermission(user?.permissions, 'news.manage');
  const canBrowseMedia =
    hasPermission(user?.permissions, 'media.read') ||
    hasPermission(user?.permissions, 'media.manage');
  const [form, setForm] = useState<NewsFormState>(EMPTY_NEWS_FORM);
  const [slugManual, setSlugManual] = useState(!!newsId);
  const [formError, setFormError] = useState('');
  const [dirty, setDirty] = useState(false);
  const newsQuery = useQuery({
    queryKey: ['admin', 'news', 'item', newsId],
    enabled: !!newsId,
    queryFn: () => api<NewsRecord>(`/news/${newsId}`),
  });
  const categoriesQuery = useQuery({
    queryKey: ['admin', 'news', 'categories'],
    queryFn: () => api<Category[]>('/news-categories'),
  });
  const galleriesQuery = useQuery({
    queryKey: ['admin', 'news', 'galleries'],
    queryFn: () => api<Gallery[]>('/gallery'),
  });
  const matchesQuery = useQuery({
    queryKey: ['admin', 'news', 'matches'],
    queryFn: () => api<Match[]>('/matches'),
  });
  const playersQuery = useQuery({
    queryKey: ['admin', 'news', 'players'],
    queryFn: () => api<Player[]>('/players?activeOnly=true'),
  });
  useEffect(() => {
    if (newsQuery.data) {
      setForm(newsRecordToForm(newsQuery.data));
      setSlugManual(true);
      setDirty(false);
    }
  }, [newsQuery.data]);
  const mutation = useMutation({
    mutationFn: () => {
      const sanitizedForm = { ...form, content: sanitizeNewsHtml(form.content) };
      const body = newsBodyFromForm(sanitizedForm, newsQuery.data?.videoUrl);
      return newsId
        ? api<NewsRecord>(`/news/${newsId}`, { method: 'PATCH', body: JSON.stringify(body) })
        : api<NewsRecord>('/news', { method: 'POST', body: JSON.stringify(body) });
    },
    onSuccess: async (saved) => {
      setDirty(false);
      await queryClient.invalidateQueries({ queryKey: NEWS_KEY });
      await queryClient.invalidateQueries({ queryKey: ['admin', 'news', 'item'] });
      if (newsId) router.push('/admin/vijesti');
      else router.replace(`/admin/vijesti/${saved.id}/uredi`);
    },
  });
  const setField = <K extends keyof NewsFormState>(key: K, value: NewsFormState[K]) => {
    setDirty(true);
    setForm((current) => ({ ...current, [key]: value }));
    if (key === 'title' && !slugManual)
      setForm((current) => ({
        ...current,
        title: value as string,
        slug: newsSlug(value as string),
      }));
  };
  const back = () => {
    if (dirty && !window.confirm('Ima nesačuvanih izmjena. Napustiti uređivač?')) return;
    router.push('/admin/vijesti');
  };
  const submit = (event: FormEvent) => {
    event.preventDefault();
    setFormError('');
    if (!canManage) {
      setFormError('Vaša uloga nema pravo kreiranja i uređivanja vijesti.');
      return;
    }
    if (form.title.trim().length < 3) {
      setFormError('Naslov mora imati najmanje 3 znaka.');
      return;
    }
    if (form.content.trim().length < 10) {
      setFormError('Sadržaj mora imati najmanje 10 znakova.');
      return;
    }
    if (!form.slug.trim() || form.slug.trim().length < 2) {
      setFormError('Slug mora imati najmanje 2 znaka.');
      return;
    }
    if (isInvalidChangedNewsVideo(form.videoUrl, newsQuery.data?.videoUrl)) {
      setFormError('Unesite ispravan YouTube link ili ostavite polje prazno.');
      return;
    }
    mutation.mutate();
  };
  if (!canManage)
    return (
      <Card className="p-8 text-center">
        <h1 className="font-display text-xl font-bold">Nije dozvoljeno uređivanje</h1>
        <p className="mt-2 text-sm text-text-muted">
          Vaša uloga nema pravo kreiranja ili uređivanja vijesti.
        </p>
        <Button className="mt-4" variant="outline" onClick={back}>
          Nazad na vijesti
        </Button>
      </Card>
    );
  if (newsId && newsQuery.isLoading)
    return (
      <div aria-busy="true" className="mx-auto max-w-6xl animate-pulse space-y-4">
        <div className="h-8 w-1/3 rounded bg-surface-deep" />
        <div className="h-80 rounded-2xl bg-surface-deep" />
      </div>
    );
  if (newsId && newsQuery.isError)
    return (
      <Card className="mx-auto max-w-3xl p-8 text-center">
        <p role="alert" className="text-sm text-danger">
          Vijest nije moguće učitati.
        </p>
        <div className="mt-3 flex justify-center gap-2">
          <Button size="sm" variant="outline" onClick={() => void newsQuery.refetch()}>
            Pokušaj ponovo
          </Button>
          <Button size="sm" variant="ghost" onClick={back}>
            Nazad
          </Button>
        </div>
      </Card>
    );

  return (
    <div className="mx-auto max-w-7xl space-y-5">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="mb-1 h-auto p-0 text-xs text-text-muted"
            onClick={back}
          >
            ← Vijesti
          </Button>
          <h1 className="font-display text-2xl font-bold">
            {newsId ? 'Uredi vijest' : 'Nova vijest'}
          </h1>
          <p className="mt-1 text-sm text-text-muted">
            Članak se kreira kao nacrt. Predaja i objava se rade iz pregleda vijesti.
          </p>
        </div>
        <div className="flex gap-2">
          <Button type="button" variant="outline" onClick={back}>
            Odustani
          </Button>
          <Button type="submit" form="news-editor-form" disabled={mutation.isPending}>
            {mutation.isPending ? 'Spremanje…' : newsId ? 'Sačuvaj izmjene' : 'Kreiraj nacrt'}
          </Button>
        </div>
      </header>
      {formError || mutation.error ? (
        <p
          role="alert"
          className="rounded-xl border border-danger/30 bg-danger/10 p-3 text-sm text-danger"
        >
          {formError || `Spremanje nije uspjelo: ${mutation.error?.message}`}
        </p>
      ) : null}
      <form
        id="news-editor-form"
        onSubmit={submit}
        className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_22rem]"
      >
        <div className="space-y-5">
          <Card className="space-y-4 p-5">
            <Field label="Naslov">
              <input
                required
                minLength={3}
                maxLength={240}
                value={form.title}
                onChange={(event) => setField('title', event.target.value)}
                className="min-h-11 w-full rounded-xl border border-[var(--border-subtle)] bg-surface-deep px-3 text-lg"
                placeholder="Naslov vijesti"
              />
            </Field>
            <Field label="Kratki opis" hint="Opcionalno">
              <textarea
                rows={3}
                maxLength={600}
                value={form.excerpt}
                onChange={(event) => setField('excerpt', event.target.value)}
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-surface-deep px-3 py-2"
                placeholder="Sažetak za karticu vijesti…"
              />
            </Field>
            <Field label="Sadržaj">
              <RichContentEditor
                value={form.content}
                onChange={(value) => setField('content', value)}
                canBrowseMedia={canBrowseMedia}
              />
            </Field>
            <Field label="Naslovna slika" hint="Putanja ili URL">
              <CoverPicker
                value={form.coverPath}
                onChange={(value) => setField('coverPath', value)}
                canBrowse={canBrowseMedia}
              />
            </Field>
          </Card>
        </div>
        <Card className="space-y-4 p-5 lg:sticky lg:top-4">
          <Field label="Slug" hint="URL adresa">
            <div className="flex gap-2">
              <input
                required
                minLength={2}
                value={form.slug}
                onChange={(event) => {
                  setSlugManual(true);
                  setField('slug', newsSlug(event.target.value));
                }}
                className="min-h-10 min-w-0 flex-1 rounded-xl border border-[var(--border-subtle)] bg-surface-deep px-3 font-mono text-sm"
              />
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => {
                  setSlugManual(false);
                  setField('slug', newsSlug(form.title));
                }}
              >
                Iz naslova
              </Button>
            </div>
            <span className="mt-1 block text-xs text-text-muted">
              /vijesti/{form.slug || 'slug-vijesti'}
            </span>
          </Field>
          <Field label="Kategorija">
            <select
              value={form.categoryId}
              onChange={(event) => setField('categoryId', event.target.value)}
              className="min-h-10 w-full rounded-xl border border-[var(--border-subtle)] bg-surface-deep px-3"
            >
              <option value="">Bez kategorije</option>
              {(categoriesQuery.data ?? []).map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </select>
            {categoriesQuery.isError ? (
              <span role="alert" className="mt-1 block text-xs text-danger">
                Kategorije nisu učitane.
              </span>
            ) : null}
          </Field>
          <Field label="Oznake" hint="Odvojite zarezom">
            <input
              value={form.tagsCsv}
              onChange={(event) => setField('tagsCsv', event.target.value)}
              placeholder="liga, derbi, omladinci"
              className="min-h-10 w-full rounded-xl border border-[var(--border-subtle)] bg-surface-deep px-3"
            />
          </Field>
          <Field label="YouTube video" hint="Opcionalno">
            <input
              type="text"
              value={form.videoUrl}
              onChange={(event) => setField('videoUrl', event.target.value)}
              placeholder="https://youtube.com/watch?v=…"
              className="min-h-10 w-full rounded-xl border border-[var(--border-subtle)] bg-surface-deep px-3"
            />
          </Field>
          <Field label="SEO naslov">
            <input
              maxLength={160}
              value={form.seoTitle}
              onChange={(event) => setField('seoTitle', event.target.value)}
              className="min-h-10 w-full rounded-xl border border-[var(--border-subtle)] bg-surface-deep px-3"
            />
          </Field>
          <Field label="SEO opis">
            <textarea
              rows={3}
              maxLength={320}
              value={form.seoDesc}
              onChange={(event) => setField('seoDesc', event.target.value)}
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-surface-deep px-3 py-2"
            />
          </Field>
          <Field label="Galerija" hint="Opcionalno">
            <select
              value={form.galleryId}
              onChange={(event) => setField('galleryId', event.target.value)}
              className="min-h-10 w-full rounded-xl border border-[var(--border-subtle)] bg-surface-deep px-3"
            >
              <option value="">Bez galerije</option>
              {(galleriesQuery.data ?? []).map((gallery) => (
                <option key={gallery.id} value={gallery.id}>
                  {gallery.title}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Planirano objavljivanje" hint="Opcionalno">
            <input
              type="datetime-local"
              value={form.scheduledAt}
              onChange={(event) => setField('scheduledAt', event.target.value)}
              className="min-h-10 w-full rounded-xl border border-[var(--border-subtle)] bg-surface-deep px-3"
            />
          </Field>
          <MultiSelect
            label="Povezane utakmice"
            options={(matchesQuery.data ?? []).map((match) => ({
              id: match.id,
              label: `${match.homeClub?.name ?? 'Domaći'} – ${match.awayClub?.name ?? 'Gostujući'} · ${new Date(match.scheduledAt).toLocaleDateString('bs-BA')}`,
            }))}
            value={form.relatedMatchIds}
            onChange={(value) => setField('relatedMatchIds', value)}
            error={matchesQuery.isError ? 'Lista utakmica nije dostupna.' : undefined}
          />
          <MultiSelect
            label="Povezani igrači"
            options={(playersQuery.data ?? []).map((player) => ({
              id: player.id,
              label: `${player.firstName} ${player.lastName}${player.number ? ` (#${player.number})` : ''}`,
            }))}
            value={form.relatedPlayerIds}
            onChange={(value) => setField('relatedPlayerIds', value)}
            error={playersQuery.isError ? 'Lista igrača nije dostupna.' : undefined}
          />
          <div className="border-t border-[var(--border-subtle)] pt-3 text-xs text-text-muted">
            Status pri čuvanju:{' '}
            <strong>{newsId ? (newsQuery.data?.status ?? '—') : 'Nacrt'}</strong>
          </div>
        </Card>
      </form>
    </div>
  );
}
