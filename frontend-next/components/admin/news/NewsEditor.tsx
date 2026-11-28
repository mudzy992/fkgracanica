'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { Button } from '../../../components/ui/button';
import { Card } from '../../../components/ui/card';
import { getAuthHeader } from '../../../lib/api';
import { useAuth } from '../../../lib/auth';
import { getApiUrl, mediaUrl } from '../../../lib/media';
import { hasPermission } from '../../../lib/permissions';
import { EMPTY_NEWS_FORM, isInvalidChangedNewsVideo, newsBodyFromForm, newsRecordToForm, newsSlug, type NewsFormState, type NewsRecord } from '../../../lib/news-admin-model';

type Category = { id: string; name: string; slug: string };
type Gallery = { id: string; title: string };
type Match = { id: string; scheduledAt: string; homeClub?: { name: string }; awayClub?: { name: string } };
type Player = { id: string; firstName: string; lastName: string; number?: number | null };
type Asset = { id: string; filename: string; originalPath: string; thumbPath?: string | null };
const NEWS_KEY = ['admin', 'news'] as const;

async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${getApiUrl()}${path}`, { ...init, headers: { ...(init?.body ? { 'Content-Type': 'application/json' } : {}), ...getAuthHeader() }, cache: 'no-store' });
  if (!response.ok) throw new Error(await response.text().catch(() => `Greška ${response.status}`));
  return response.json() as Promise<T>;
}

function Field({ label, children, hint }: { label: string; children: React.ReactNode; hint?: string }) {
  return <label className="block text-sm"><span className="font-medium">{label}</span>{hint ? <span className="ml-2 text-xs text-text-muted">{hint}</span> : null}<div className="mt-1">{children}</div></label>;
}

function CoverPicker({ value, onChange, canBrowse }: { value: string; onChange: (path: string) => void; canBrowse: boolean }) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const mediaQuery = useQuery({
    queryKey: ['news-editor', 'cover-assets', search], enabled: open && canBrowse,
    queryFn: async (): Promise<Asset[]> => {
      const query = new URLSearchParams({ page: '1', limit: '48' });
      if (search.trim()) query.set('search', search.trim());
      const response = await fetch(`${getApiUrl()}/media/assets?${query}`, { headers: getAuthHeader(), cache: 'no-store' });
      if (!response.ok) throw new Error('Medijska biblioteka zahtijeva media.read. Putanju možete unijeti ručno.');
      const data = await response.json();
      return Array.isArray(data) ? data : data.data ?? data.items ?? [];
    },
  });
  return <div className="space-y-2">
    <div className="flex flex-col gap-2 sm:flex-row"><input aria-label="Putanja naslovne slike" value={value} onChange={(event) => onChange(event.target.value)} placeholder="Putanja slike iz medijske biblioteke" className="min-h-10 min-w-0 flex-1 rounded-xl border border-[var(--border-subtle)] bg-surface-deep px-3 text-sm"/>{canBrowse ? <Button type="button" size="sm" variant="outline" onClick={() => setOpen(true)}>Odaberi medij</Button> : null}{value ? <Button type="button" size="sm" variant="ghost" onClick={() => onChange('')}>Ukloni</Button> : null}</div>
    {value ? <img src={mediaUrl(value, 'medium')} alt="Pregled naslovne slike" className="max-h-64 w-full rounded-xl border border-[var(--border-subtle)] bg-surface-deep object-contain"/> : null}
    {open ? <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-3"><section role="dialog" aria-modal="true" aria-labelledby="news-cover-title" className="flex max-h-[90dvh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-background"><header className="flex items-center justify-between border-b border-[var(--border-subtle)] p-4"><h2 id="news-cover-title" className="font-semibold">Odaberi naslovnu sliku</h2><Button size="sm" variant="ghost" onClick={() => setOpen(false)}>Zatvori</Button></header><div className="space-y-3 overflow-y-auto p-4"><input type="search" aria-label="Pretraži medijsku biblioteku" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Pretraži fajlove…" className="min-h-10 w-full rounded-xl border border-[var(--border-subtle)] bg-surface-deep px-3"/>{mediaQuery.isError ? <p role="alert" className="text-sm text-danger">{mediaQuery.error.message}</p> : mediaQuery.isLoading ? <p className="py-6 text-sm text-text-muted">Učitavanje slika…</p> : <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 md:grid-cols-6">{(mediaQuery.data ?? []).map((asset) => <button type="button" key={asset.id} onClick={() => { onChange(asset.originalPath); setOpen(false); }} className="overflow-hidden rounded-xl border border-[var(--border-subtle)] text-left hover:border-primary"><img src={mediaUrl(asset.thumbPath ?? asset.originalPath, 'thumb')} alt={asset.filename} className="aspect-square w-full object-cover"/><span className="block truncate p-2 text-xs">{asset.filename}</span></button>)}</div>}</div></section></div> : null}
  </div>;
}

function RichContentEditor({ value, onChange, canBrowseMedia }: { value: string; onChange: (html: string) => void; canBrowseMedia: boolean }) {
  const ref = useRef<HTMLTextAreaElement>(null);
  const [mediaOpen, setMediaOpen] = useState(false);
  const [mediaSearch, setMediaSearch] = useState('');
  const [insertError, setInsertError] = useState('');
  const assetsQuery = useQuery({
    queryKey: ['news-editor', 'body-assets', mediaSearch], enabled: mediaOpen && canBrowseMedia,
    queryFn: async (): Promise<Asset[]> => {
      const query = new URLSearchParams({ page: '1', limit: '48' });
      if (mediaSearch.trim()) query.set('search', mediaSearch.trim());
      const response = await fetch(`${getApiUrl()}/media/assets?${query}`, { headers: getAuthHeader(), cache: 'no-store' });
      if (!response.ok) throw new Error('Medijska biblioteka zahtijeva media.read.');
      const data = await response.json();
      return Array.isArray(data) ? data : data.data ?? data.items ?? [];
    },
  });
  const insertHtml = (html: string) => {
    const input = ref.current;
    if (!input) return;
    const start = input.selectionStart; const end = input.selectionEnd;
    onChange(`${value.slice(0, start)}${html}${value.slice(end)}`);
    requestAnimationFrame(() => { input.focus(); input.setSelectionRange(start + html.length, start + html.length); });
  };
  const wrapSelection = (tag: string) => {
    const input = ref.current;
    if (!input) return;
    const start = input.selectionStart; const end = input.selectionEnd;
    const selected = value.slice(start, end) || 'tekst';
    const insert = `<${tag}>${selected}</${tag}>`;
    onChange(`${value.slice(0, start)}${insert}${value.slice(end)}`);
    requestAnimationFrame(() => { input.focus(); input.setSelectionRange(start + tag.length + 2, start + tag.length + 2 + selected.length); });
  };
  const makeList = (tag: 'ul' | 'ol') => {
    const input = ref.current;
    if (!input) return;
    const start = input.selectionStart; const end = input.selectionEnd;
    const lines = (value.slice(start, end) || 'Stavka').split('\n').map((line) => `<li>${line}</li>`).join('');
    insertHtml(`<${tag}>${lines}</${tag}>`);
  };
  const insertImage = (path: string, alt: string) => {
    const src = mediaUrl(path) ?? path;
    try {
      const parsed = new URL(src, window.location.origin);
      if (!['http:', 'https:'].includes(parsed.protocol)) throw new Error('unsafe scheme');
    } catch {
      setInsertError('Unesite ispravan URL slike.');
      return;
    }
    insertHtml(`<img src="${src.replaceAll('&', '&amp;').replaceAll('"', '&quot;')}" alt="${alt.replaceAll('&', '&amp;').replaceAll('"', '&quot;')}" />`);
    setMediaOpen(false);
  };
  const insertLink = () => {
    const url = window.prompt('URL linka:', 'https://');
    if (!url?.trim()) return;
    let parsed: URL;
    try { parsed = new URL(url.trim()); } catch { setInsertError('Unesite ispravan URL linka.'); return; }
    if (!['https:', 'http:', 'mailto:'].includes(parsed.protocol)) { setInsertError('Dozvoljeni su samo http, https ili mailto linkovi.'); return; }
    const input = ref.current; const selected = input ? value.slice(input.selectionStart, input.selectionEnd) : '';
    setInsertError(''); insertHtml(`<a href="${url.trim().replaceAll('&', '&amp;').replaceAll('"', '&quot;')}">${selected || 'link'}</a>`);
  };
  return <div className="overflow-hidden rounded-xl border border-[var(--border-subtle)]"><div className="flex flex-wrap gap-1 border-b border-[var(--border-subtle)] bg-surface/50 p-2" aria-label="Alati za formatiranje"><Button type="button" size="sm" variant="outline" onClick={() => wrapSelection('strong')}><strong>B</strong></Button><Button type="button" size="sm" variant="outline" onClick={() => wrapSelection('em')}><em>I</em></Button><Button type="button" size="sm" variant="outline" onClick={() => wrapSelection('u')}>U</Button><Button type="button" size="sm" variant="outline" onClick={() => wrapSelection('h2')}>H2</Button><Button type="button" size="sm" variant="outline" onClick={() => wrapSelection('h3')}>H3</Button><Button type="button" size="sm" variant="outline" onClick={() => makeList('ul')}>• Lista</Button><Button type="button" size="sm" variant="outline" onClick={() => makeList('ol')}>1. Lista</Button><Button type="button" size="sm" variant="outline" onClick={() => wrapSelection('blockquote')}>Citat</Button><Button type="button" size="sm" variant="outline" onClick={insertLink}>Link</Button><Button type="button" size="sm" variant="outline" onClick={() => setMediaOpen(true)}>Slika</Button></div>{insertError ? <p role="alert" className="px-3 py-2 text-sm text-danger">{insertError}</p> : null}<textarea ref={ref} required minLength={10} value={value} onChange={(event) => onChange(event.target.value)} rows={18} aria-label="Sadržaj vijesti" className="w-full resize-y bg-background p-4 font-mono text-sm leading-relaxed outline-none" placeholder="Napišite vijest. Označite tekst pa koristite alate za formatiranje i umetanje medija."/>{mediaOpen ? <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-3"><section role="dialog" aria-modal="true" aria-labelledby="news-body-media-title" className="flex max-h-[90dvh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-background"><header className="flex items-center justify-between border-b border-[var(--border-subtle)] p-4"><h2 id="news-body-media-title" className="font-semibold">Umetni sliku u sadržaj</h2><Button type="button" size="sm" variant="ghost" onClick={() => setMediaOpen(false)}>Zatvori</Button></header><div className="space-y-3 overflow-y-auto p-4"><div className="flex gap-2"><input type="search" aria-label="Pretraži medije za sadržaj" value={mediaSearch} onChange={(event) => setMediaSearch(event.target.value)} placeholder="Pretraži medije…" className="min-h-10 min-w-0 flex-1 rounded-xl border border-[var(--border-subtle)] bg-surface-deep px-3"/><Button type="button" size="sm" variant="outline" onClick={() => { const url = window.prompt('URL slike:', 'https://'); if (url?.trim()) insertImage(url.trim(), ''); }}>URL slike</Button></div>{!canBrowseMedia ? <p className="text-sm text-text-muted">Za pregled biblioteke potrebna je media.read. Možete umetnuti URL slike.</p> : null}{assetsQuery.isError ? <p role="alert" className="text-sm text-danger">{assetsQuery.error.message}</p> : null}{assetsQuery.isLoading ? <p className="text-sm text-text-muted">Učitavanje…</p> : <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">{(assetsQuery.data ?? []).map((asset) => <button key={asset.id} type="button" onClick={() => insertImage(asset.originalPath, asset.filename)} className="overflow-hidden rounded-xl border border-[var(--border-subtle)] text-left hover:border-primary"><img src={mediaUrl(asset.thumbPath ?? asset.originalPath, 'thumb')} alt={asset.filename} className="aspect-square w-full object-cover"/><span className="block truncate p-2 text-xs">{asset.filename}</span></button>)}</div>}</div></section></div> : null}</div>;
}
export function NewsEditor({ newsId }: { newsId: string | null }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const canManage = hasPermission(user?.permissions, 'news.manage');
  const canBrowseMedia = hasPermission(user?.permissions, 'media.read') || hasPermission(user?.permissions, 'media.manage');
  const [form, setForm] = useState<NewsFormState>(EMPTY_NEWS_FORM);
  const [slugManual, setSlugManual] = useState(!!newsId);
  const [formError, setFormError] = useState('');
  const [dirty, setDirty] = useState(false);
  const newsQuery = useQuery({ queryKey: ['admin', 'news', 'item', newsId], enabled: !!newsId, queryFn: () => api<NewsRecord>(`/news/${newsId}`) });
  const categoriesQuery = useQuery({ queryKey: ['admin', 'news', 'categories'], queryFn: () => api<Category[]>('/news-categories') });
  const galleriesQuery = useQuery({ queryKey: ['admin', 'news', 'galleries'], queryFn: () => api<Gallery[]>('/gallery') });
  const matchesQuery = useQuery({ queryKey: ['admin', 'news', 'matches'], queryFn: () => api<Match[]>('/matches') });
  const playersQuery = useQuery({ queryKey: ['admin', 'news', 'players'], queryFn: () => api<Player[]>('/players?activeOnly=true') });
  useEffect(() => { if (newsQuery.data) { setForm(newsRecordToForm(newsQuery.data)); setSlugManual(true); setDirty(false); } }, [newsQuery.data]);
  const mutation = useMutation({
    mutationFn: () => {
      const body = newsBodyFromForm(form, newsQuery.data?.videoUrl);
      return newsId ? api<NewsRecord>(`/news/${newsId}`, { method: 'PATCH', body: JSON.stringify(body) }) : api<NewsRecord>('/news', { method: 'POST', body: JSON.stringify(body) });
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
    setDirty(true); setForm((current) => ({ ...current, [key]: value }));
    if (key === 'title' && !slugManual) setForm((current) => ({ ...current, title: value as string, slug: newsSlug(value as string) }));
  };
  const back = () => { if (dirty && !window.confirm('Ima nesačuvanih izmjena. Napustiti uređivač?')) return; router.push('/admin/vijesti'); };
  const submit = (event: FormEvent) => {
    event.preventDefault(); setFormError('');
    if (!canManage) { setFormError('Za kreiranje i uređivanje potrebna je dozvola news.manage.'); return; }
    if (form.title.trim().length < 3) { setFormError('Naslov mora imati najmanje 3 znaka.'); return; }
    if (form.content.trim().length < 10) { setFormError('Sadržaj mora imati najmanje 10 znakova.'); return; }
    if (!form.slug.trim() || form.slug.trim().length < 2) { setFormError('Slug mora imati najmanje 2 znaka.'); return; }
    if (isInvalidChangedNewsVideo(form.videoUrl, newsQuery.data?.videoUrl)) { setFormError('Unesite ispravan YouTube link ili ostavite polje prazno.'); return; }
    mutation.mutate();
  };
  if (!canManage) return <Card className="p-8 text-center"><h1 className="font-display text-xl font-bold">Nije dozvoljeno uređivanje</h1><p className="mt-2 text-sm text-text-muted">Kreiranje i uređivanje vijesti zahtijeva news.manage.</p><Button className="mt-4" variant="outline" onClick={back}>Nazad na vijesti</Button></Card>;
  if (newsId && newsQuery.isLoading) return <div aria-busy="true" className="mx-auto max-w-6xl animate-pulse space-y-4"><div className="h-8 w-1/3 rounded bg-surface-deep"/><div className="h-80 rounded-2xl bg-surface-deep"/></div>;
  if (newsId && newsQuery.isError) return <Card className="mx-auto max-w-3xl p-8 text-center"><p role="alert" className="text-sm text-danger">Vijest nije moguće učitati.</p><div className="mt-3 flex justify-center gap-2"><Button size="sm" variant="outline" onClick={() => void newsQuery.refetch()}>Pokušaj ponovo</Button><Button size="sm" variant="ghost" onClick={back}>Nazad</Button></div></Card>;

  return <div className="mx-auto max-w-7xl space-y-5">
    <header className="flex flex-wrap items-start justify-between gap-3"><div><Button type="button" variant="ghost" size="sm" className="mb-1 h-auto p-0 text-xs text-text-muted" onClick={back}>← Vijesti</Button><h1 className="font-display text-2xl font-bold">{newsId ? 'Uredi vijest' : 'Nova vijest'}</h1><p className="mt-1 text-sm text-text-muted">Članak se kreira kao nacrt. Predaja i objava se rade iz pregleda vijesti.</p></div><div className="flex gap-2"><Button type="button" variant="outline" onClick={back}>Odustani</Button><Button type="submit" form="news-editor-form" disabled={mutation.isPending}>{mutation.isPending ? 'Spremanje…' : newsId ? 'Sačuvaj izmjene' : 'Kreiraj nacrt'}</Button></div></header>
    {formError || mutation.error ? <p role="alert" className="rounded-xl border border-danger/30 bg-danger/10 p-3 text-sm text-danger">{formError || `Spremanje nije uspjelo: ${mutation.error?.message}`}</p> : null}
    <form id="news-editor-form" onSubmit={submit} className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_22rem]">
      <div className="space-y-5">
        <Card className="space-y-4 p-5"><Field label="Naslov"><input required minLength={3} maxLength={240} value={form.title} onChange={(event) => setField('title', event.target.value)} className="min-h-11 w-full rounded-xl border border-[var(--border-subtle)] bg-surface-deep px-3 text-lg" placeholder="Naslov vijesti"/></Field><Field label="Kratki opis" hint="Opcionalno"><textarea rows={3} maxLength={600} value={form.excerpt} onChange={(event) => setField('excerpt', event.target.value)} className="w-full rounded-xl border border-[var(--border-subtle)] bg-surface-deep px-3 py-2" placeholder="Sažetak za karticu vijesti…"/></Field><Field label="Sadržaj"><RichContentEditor value={form.content} onChange={(value) => setField('content', value)} canBrowseMedia={canBrowseMedia}/></Field><Field label="Naslovna slika" hint="Putanja ili URL"><CoverPicker value={form.coverPath} onChange={(value) => setField('coverPath', value)} canBrowse={canBrowseMedia}/></Field></Card>
      </div>
      <Card className="space-y-4 p-5 lg:sticky lg:top-4">
        <Field label="Slug" hint="URL adresa"><div className="flex gap-2"><input required minLength={2} value={form.slug} onChange={(event) => { setSlugManual(true); setField('slug', newsSlug(event.target.value)); }} className="min-h-10 min-w-0 flex-1 rounded-xl border border-[var(--border-subtle)] bg-surface-deep px-3 font-mono text-sm"/><Button type="button" size="sm" variant="outline" onClick={() => { setSlugManual(false); setField('slug', newsSlug(form.title)); }}>Iz naslova</Button></div><span className="mt-1 block text-xs text-text-muted">/vijesti/{form.slug || 'slug-vijesti'}</span></Field>
        <Field label="Kategorija"><select value={form.categoryId} onChange={(event) => setField('categoryId', event.target.value)} className="min-h-10 w-full rounded-xl border border-[var(--border-subtle)] bg-surface-deep px-3"><option value="">Bez kategorije</option>{(categoriesQuery.data ?? []).map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}</select>{categoriesQuery.isError ? <span role="alert" className="mt-1 block text-xs text-danger">Kategorije nisu učitane.</span> : null}</Field>
        <Field label="Oznake" hint="Odvojite zarezom"><input value={form.tagsCsv} onChange={(event) => setField('tagsCsv', event.target.value)} placeholder="liga, derbi, omladinci" className="min-h-10 w-full rounded-xl border border-[var(--border-subtle)] bg-surface-deep px-3"/></Field>
        <Field label="YouTube video" hint="Opcionalno"><input type="text" value={form.videoUrl} onChange={(event) => setField('videoUrl', event.target.value)} placeholder="https://youtube.com/watch?v=…" className="min-h-10 w-full rounded-xl border border-[var(--border-subtle)] bg-surface-deep px-3"/></Field>
        <Field label="SEO naslov"><input maxLength={160} value={form.seoTitle} onChange={(event) => setField('seoTitle', event.target.value)} className="min-h-10 w-full rounded-xl border border-[var(--border-subtle)] bg-surface-deep px-3"/></Field>
        <Field label="SEO opis"><textarea rows={3} maxLength={320} value={form.seoDesc} onChange={(event) => setField('seoDesc', event.target.value)} className="w-full rounded-xl border border-[var(--border-subtle)] bg-surface-deep px-3 py-2"/></Field>
        <Field label="Galerija" hint="Opcionalno"><select value={form.galleryId} onChange={(event) => setField('galleryId', event.target.value)} className="min-h-10 w-full rounded-xl border border-[var(--border-subtle)] bg-surface-deep px-3"><option value="">Bez galerije</option>{(galleriesQuery.data ?? []).map((gallery) => <option key={gallery.id} value={gallery.id}>{gallery.title}</option>)}</select></Field>
        <Field label="Planirano objavljivanje" hint="Opcionalno"><input type="datetime-local" value={form.scheduledAt} onChange={(event) => setField('scheduledAt', event.target.value)} className="min-h-10 w-full rounded-xl border border-[var(--border-subtle)] bg-surface-deep px-3"/></Field>
        <MultiSelect label="Povezane utakmice" options={(matchesQuery.data ?? []).map((match) => ({ id: match.id, label: `${match.homeClub?.name ?? 'Domaći'} – ${match.awayClub?.name ?? 'Gostujući'} · ${new Date(match.scheduledAt).toLocaleDateString('bs-BA')}` }))} value={form.relatedMatchIds} onChange={(value) => setField('relatedMatchIds', value)} error={matchesQuery.isError ? 'Lista utakmica nije dostupna.' : undefined}/>
        <MultiSelect label="Povezani igrači" options={(playersQuery.data ?? []).map((player) => ({ id: player.id, label: `${player.firstName} ${player.lastName}${player.number ? ` (#${player.number})` : ''}` }))} value={form.relatedPlayerIds} onChange={(value) => setField('relatedPlayerIds', value)} error={playersQuery.isError ? 'Lista igrača nije dostupna.' : undefined}/>
        <div className="border-t border-[var(--border-subtle)] pt-3 text-xs text-text-muted">Status pri čuvanju: <strong>{newsId ? newsQuery.data?.status ?? '—' : 'Nacrt'}</strong></div>
      </Card>
    </form>
  </div>;
}

function MultiSelect({ label, options, value, onChange, error }: { label: string; options: { id: string; label: string }[]; value: string[]; onChange: (ids: string[]) => void; error?: string }) {
  return <Field label={label} hint="Ctrl/Cmd za više"><select multiple value={value} onChange={(event) => onChange(Array.from(event.currentTarget.selectedOptions, (option) => option.value))} className="min-h-24 w-full rounded-xl border border-[var(--border-subtle)] bg-surface-deep px-2 py-2 text-sm">{options.map((option) => <option key={option.id} value={option.id}>{option.label}</option>)}</select>{error ? <span role="alert" className="mt-1 block text-xs text-danger">{error}</span> : null}</Field>;
}
