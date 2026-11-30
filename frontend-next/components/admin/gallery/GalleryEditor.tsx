'use client';

import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { Button } from '../../../components/ui/button';
import { Card } from '../../../components/ui/card';
import { getAuthHeader } from '../../../lib/api';
import { useAuth } from '../../../lib/auth';
import {
  EMPTY_GALLERY_FORM,
  galleryBodyFromForm,
  galleryRecordToForm,
  moveGalleryPhoto,
  uniqueGalleryPaths,
  type GalleryRecord,
} from '../../../lib/gallery-admin-model';
import { getApiUrl, mediaUrl } from '../../../lib/media';
import { hasPermission } from '../../../lib/permissions';

type Asset = { id: string; filename: string; originalPath: string; thumbPath?: string | null };
type Folder = { id: string; name: string; parentId?: string | null; children?: Folder[] };
type PageResult<T> = { data?: T[]; items?: T[]; meta?: { totalPages?: number; total?: number } };
const GALLERY_KEY = ['admin', 'gallery'] as const;

async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${getApiUrl()}${path}`, {
    ...init,
    headers: { ...(init?.body ? { 'Content-Type': 'application/json' } : {}), ...getAuthHeader() },
    cache: 'no-store',
  });
  if (!response.ok) throw new Error(await response.text().catch(() => `Greška ${response.status}`));
  return response.json() as Promise<T>;
}

function flattenFolders(folders: Folder[], prefix = ''): { id: string; label: string }[] {
  return folders.flatMap((folder) => [
    { id: folder.id, label: `${prefix}${folder.name}` },
    ...flattenFolders(folder.children ?? [], `${prefix}${folder.name} / `),
  ]);
}

export function GalleryEditor({ galleryId }: { galleryId: string | null }) {
  const router = useRouter();
  const client = useQueryClient();
  const { user } = useAuth();
  const canManage = hasPermission(user?.permissions, 'gallery.manage');
  const canReadMedia =
    hasPermission(user?.permissions, 'media.read') ||
    hasPermission(user?.permissions, 'media.manage');
  const [form, setForm] = useState(EMPTY_GALLERY_FORM);
  const [dirty, setDirty] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [pickerOpen, setPickerOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [folderId, setFolderId] = useState('');
  const [picked, setPicked] = useState<string[]>([]);
  const [photoError, setPhotoError] = useState('');
  const [photoProgress, setPhotoProgress] = useState('');
  const lastServerValues = useRef<{ id: string; title: string; description: string } | null>(null);
  const detail = useQuery({
    queryKey: ['admin', 'gallery', 'item', galleryId],
    enabled: !!galleryId,
    queryFn: () => api<GalleryRecord>(`/gallery/${galleryId}`),
  });
  const folders = useQuery({
    queryKey: ['gallery-editor', 'media-folders'],
    enabled: pickerOpen && canReadMedia,
    queryFn: () => api<Folder[]>('/media/folders'),
  });
  const assetParams = new URLSearchParams({ page: '1', limit: '60' });
  if (folderId && !search.trim()) assetParams.set('folderId', folderId);
  if (search.trim()) assetParams.set('search', search.trim());
  const assets = useQuery({
    queryKey: ['gallery-editor', 'media-assets', folderId, search],
    enabled: pickerOpen && canReadMedia,
    queryFn: async () => {
      const result = await api<PageResult<Asset> | Asset[]>(`/media/assets?${assetParams}`);
      return Array.isArray(result) ? result : (result.data ?? result.items ?? []);
    },
  });
  useEffect(() => {
    const incoming = detail.data;
    if (!incoming) return;
    const previous = lastServerValues.current;
    const values = galleryRecordToForm(incoming);
    if (previous?.id !== incoming.id) {
      lastServerValues.current = { id: incoming.id, ...values };
      setForm(values);
      setDirty(false);
      return;
    }
    lastServerValues.current = { id: incoming.id, ...values };
    // Photo operations refetch the album too; preserve an in-progress title/description edit.
    if (!dirty) setForm(values);
  }, [detail.data, dirty]);
  const photos = detail.data?.photos ?? [];
  const photoPaths = useMemo(() => photos.map((photo) => photo.path), [photos]);

  const save = useMutation({
    mutationFn: () =>
      api<GalleryRecord>(galleryId ? `/gallery/${galleryId}` : '/gallery', {
        method: galleryId ? 'PATCH' : 'POST',
        body: JSON.stringify(galleryBodyFromForm(form)),
      }),
    onSuccess: async (saved) => {
      setDirty(false);
      setSaveError('');
      await client.invalidateQueries({ queryKey: GALLERY_KEY });
      await client.invalidateQueries({ queryKey: ['admin', 'gallery', 'item'] });
      if (galleryId) {
        await detail.refetch();
      } else router.replace(`/admin/galerija/${saved.id}/uredi`);
    },
    onError: (error) =>
      setSaveError(error instanceof Error ? error.message : 'Spremanje nije uspjelo.'),
  });
  const updatePhotos = useMutation({
    mutationFn: async (paths: string[]) => {
      let added = 0;
      for (const path of paths) {
        setPhotoProgress(`Dodavanje fotografije ${added + 1} od ${paths.length}…`);
        await api(`/gallery/${galleryId}/photos`, {
          method: 'POST',
          body: JSON.stringify({ path }),
        });
        added++;
      }
      return added;
    },
    onSettled: async () => {
      await client.invalidateQueries({ queryKey: ['admin', 'gallery', 'item', galleryId] });
      await client.invalidateQueries({ queryKey: GALLERY_KEY });
    },
  });
  const reorder = useMutation({
    mutationFn: (photoIds: string[]) =>
      api(`/gallery/${galleryId}/photos/reorder`, {
        method: 'POST',
        body: JSON.stringify({ photoIds }),
      }),
    onSuccess: async () => {
      await client.invalidateQueries({ queryKey: ['admin', 'gallery', 'item', galleryId] });
      await client.invalidateQueries({ queryKey: GALLERY_KEY });
    },
  });
  const removePhoto = useMutation({
    mutationFn: (photoId: string) =>
      api(`/gallery/${galleryId}/photos/${photoId}`, { method: 'DELETE' }),
    onSuccess: async () => {
      await client.invalidateQueries({ queryKey: ['admin', 'gallery', 'item', galleryId] });
      await client.invalidateQueries({ queryKey: GALLERY_KEY });
    },
  });

  const back = () => {
    if (dirty && !window.confirm('Imate nesačuvane izmjene albuma. Napustiti uređivač?')) return;
    router.push('/admin/galerija');
  };
  const updateField = (key: keyof typeof form, value: string) => {
    setDirty(true);
    setForm((current) => ({ ...current, [key]: value }));
  };
  const submit = (event: FormEvent) => {
    event.preventDefault();
    setSaveError('');
    if (!canManage) {
      setSaveError('Potrebna je dozvola gallery.manage.');
      return;
    }
    if (form.title.trim().length < 2) {
      setSaveError('Naslov albuma mora imati najmanje 2 znaka.');
      return;
    }
    save.mutate();
  };
  const addPaths = async (candidatePaths: string[]) => {
    if (!galleryId) return;
    setPhotoError('');
    setPhotoProgress('');
    const fresh = uniqueGalleryPaths(candidatePaths, photoPaths);
    if (!fresh.length) {
      setPickerOpen(false);
      setPicked([]);
      return;
    }
    try {
      await updatePhotos.mutateAsync(fresh);
      setPickerOpen(false);
      setPicked([]);
      setPhotoProgress(`${fresh.length} fotografija dodano.`);
    } catch (error) {
      setPhotoError(
        `Dodavanje je prekinuto; neke fotografije su možda već dodane. Osvježite album prije ponavljanja. ${error instanceof Error ? error.message : ''}`,
      );
    }
  };
  const addWholeFolder = async () => {
    if (!folderId) return;
    setPhotoError('');
    setPhotoProgress('Učitavanje sadržaja mape…');
    try {
      const paths: string[] = [];
      for (let page = 1; page <= 100; page++) {
        const query = new URLSearchParams({ page: String(page), limit: '100', folderId });
        const result = await api<PageResult<Asset> | Asset[]>(`/media/assets?${query}`);
        const pageAssets = Array.isArray(result) ? result : (result.data ?? result.items ?? []);
        paths.push(...pageAssets.map((asset) => asset.originalPath));
        if (
          Array.isArray(result) ||
          pageAssets.length < 100 ||
          (result.meta?.totalPages && page >= result.meta.totalPages)
        )
          break;
      }
      await addPaths(paths);
    } catch (error) {
      setPhotoError(error instanceof Error ? error.message : 'Mapu nije moguće učitati.');
    }
  };
  const movePhoto = (index: number, direction: -1 | 1) => {
    const current = photos.map((photo) => photo.id);
    const ids = moveGalleryPhoto(current, index, direction);
    if (ids.some((id, i) => id !== current[i])) reorder.mutate(ids);
  };

  if (!canManage)
    return (
      <Card className="p-8 text-center">
        <h1 className="font-display text-xl font-bold">Uređivanje nije dozvoljeno</h1>
        <p className="mt-2 text-sm text-text-muted">
          Kreiranje i uređivanje albuma zahtijeva gallery.manage.
        </p>
        <Button className="mt-4" variant="outline" onClick={back}>
          Nazad na galerije
        </Button>
      </Card>
    );
  if (galleryId && detail.isLoading)
    return (
      <div aria-busy="true" className="mx-auto max-w-6xl animate-pulse space-y-4">
        <div className="h-8 w-1/3 rounded bg-surface-deep" />
        <div className="h-64 rounded-2xl bg-surface-deep" />
      </div>
    );
  if (galleryId && detail.isError)
    return (
      <Card className="mx-auto max-w-3xl p-8 text-center">
        <p role="alert" className="text-sm text-danger">
          Album nije moguće učitati.
        </p>
        <div className="mt-3 flex justify-center gap-2">
          <Button size="sm" variant="outline" onClick={() => void detail.refetch()}>
            Pokušaj ponovo
          </Button>
          <Button size="sm" variant="ghost" onClick={back}>
            Nazad
          </Button>
        </div>
      </Card>
    );

  return (
    <div className="mx-auto max-w-6xl space-y-5">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <Button
            type="button"
            size="sm"
            variant="ghost"
            className="mb-1 h-auto p-0 text-xs text-text-muted"
            onClick={back}
          >
            ← Galerija
          </Button>
          <h1 className="font-display text-2xl font-bold">
            {galleryId ? 'Uredi album' : 'Novi album'}
          </h1>
          <p className="mt-1 text-sm text-text-muted">
            Novi album se kreira kao nacrt. Objavu odobrava korisnik s gallery.approve.
          </p>
        </div>
        <div className="flex gap-2">
          <Button type="button" variant="outline" onClick={back}>
            Odustani
          </Button>
          <Button
            type="submit"
            form="gallery-editor-form"
            disabled={save.isPending || !form.title.trim()}
          >
            {save.isPending ? 'Spremanje…' : galleryId ? 'Sačuvaj izmjene' : 'Kreiraj album'}
          </Button>
        </div>
      </header>
      {saveError ? (
        <p
          role="alert"
          className="rounded-xl border border-danger/30 bg-danger/10 p-3 text-sm text-danger"
        >
          {saveError}
        </p>
      ) : null}
      <form
        id="gallery-editor-form"
        onSubmit={submit}
        className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_20rem]"
      >
        <Card className="space-y-4 p-5">
          <label className="block text-sm font-medium">
            Naslov albuma
            <input
              required
              minLength={2}
              maxLength={180}
              value={form.title}
              onChange={(event) => updateField('title', event.target.value)}
              className="mt-1 min-h-11 w-full rounded-xl border border-[var(--border-subtle)] bg-surface-deep px-3 text-lg"
              placeholder="npr. Kup utakmica"
            />
          </label>
          <label className="block text-sm font-medium">
            Opis <span className="font-normal text-text-muted">(opcionalno)</span>
            <textarea
              rows={6}
              maxLength={3000}
              value={form.description}
              onChange={(event) => updateField('description', event.target.value)}
              className="mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-surface-deep px-3 py-2"
              placeholder="Kratak opis albuma…"
            />
          </label>
          {galleryId ? (
            <div className="rounded-xl bg-surface/50 p-3 text-xs text-text-muted">
              URL: <code>/galerija/{detail.data?.slug}</code>
            </div>
          ) : null}
        </Card>
        <Card className="space-y-3 p-5">
          <h2 className="font-semibold">Pregled</h2>
          <div className="rounded-xl border border-[var(--border-subtle)] bg-surface/40 p-3 text-sm">
            <span className="block text-xs text-text-muted">Naslov</span>
            <span className="mt-1 block font-medium">{form.title || 'Naziv albuma'}</span>
          </div>
          {galleryId ? (
            <>
              <div className="rounded-xl border border-[var(--border-subtle)] bg-surface/40 p-3 text-sm">
                <span className="block text-xs text-text-muted">Status</span>
                <span className="mt-1 block font-medium">{detail.data?.status ?? '—'}</span>
              </div>
              <div className="rounded-xl border border-[var(--border-subtle)] bg-surface/40 p-3 text-sm">
                <span className="block text-xs text-text-muted">Fotografije</span>
                <span className="mt-1 block font-medium">{photos.length}</span>
              </div>
            </>
          ) : (
            <p className="text-xs text-text-muted">
              Fotografije možete dodati nakon kreiranja albuma.
            </p>
          )}
        </Card>
      </form>

      {galleryId ? (
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-xl font-semibold">
                Fotografije <span className="text-sm text-text-muted">({photos.length})</span>
              </h2>
              <p className="mt-1 text-sm text-text-muted">
                Prevucite ih? Koristite strelice za promjenu redoslijeda fotografija.
              </p>
            </div>
            <Button
              type="button"
              onClick={() => {
                setPickerOpen(true);
                setPhotoError('');
              }}
            >
              Dodaj fotografije
            </Button>
          </div>
          {photoError || reorder.error || removePhoto.error ? (
            <p
              role="alert"
              className="rounded-xl border border-danger/30 bg-danger/10 p-3 text-sm text-danger"
            >
              {photoError || reorder.error?.message || removePhoto.error?.message}
            </p>
          ) : null}
          {photoProgress ? (
            <p role="status" className="text-sm text-text-muted">
              {photoProgress}
            </p>
          ) : null}
          {photos.length ? (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {photos.map((photo, index) => (
                <Card key={photo.id} className="group overflow-hidden">
                  <img
                    src={mediaUrl(photo.path, 'medium')}
                    alt={photo.caption ?? ''}
                    className="aspect-[4/3] w-full bg-surface-deep object-cover"
                  />
                  <div className="flex items-center justify-between gap-2 p-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">
                        {photo.caption || photo.path.split('/').pop()}
                      </p>
                      <p className="text-xs text-text-muted">Pozicija {index + 1}</p>
                    </div>
                    <div className="flex shrink-0 gap-1">
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        aria-label={`Pomjeri fotografiju ${index + 1} gore`}
                        disabled={index === 0 || reorder.isPending || updatePhotos.isPending}
                        onClick={() => movePhoto(index, -1)}
                      >
                        ↑
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        aria-label={`Pomjeri fotografiju ${index + 1} dole`}
                        disabled={
                          index === photos.length - 1 || reorder.isPending || updatePhotos.isPending
                        }
                        onClick={() => movePhoto(index, 1)}
                      >
                        ↓
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        aria-label={`Ukloni fotografiju ${index + 1}`}
                        disabled={removePhoto.isPending || updatePhotos.isPending}
                        onClick={() => {
                          if (window.confirm('Ukloniti ovu fotografiju iz albuma?'))
                            removePhoto.mutate(photo.id);
                        }}
                      >
                        Ukloni
                      </Button>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          ) : (
            <Card className="p-10 text-center text-sm text-text-muted">
              Album još nema fotografija. Odaberite slike iz medijske biblioteke ili dodajte cijelu
              mapu.
            </Card>
          )}
        </section>
      ) : null}

      {pickerOpen && galleryId ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-3">
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="gallery-photo-picker-title"
            className="flex max-h-[92dvh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-background"
          >
            <header className="flex items-center justify-between border-b border-[var(--border-subtle)] p-4">
              <div>
                <h2 id="gallery-photo-picker-title" className="font-display text-lg font-semibold">
                  Dodaj fotografije
                </h2>
                <p className="text-xs text-text-muted">Postojeće i duplikati će biti preskočeni.</p>
              </div>
              <Button size="sm" variant="ghost" onClick={() => setPickerOpen(false)}>
                Zatvori
              </Button>
            </header>
            <div className="grid min-h-0 gap-4 overflow-y-auto p-4 md:grid-cols-[14rem_1fr]">
              <div className="space-y-4">
                <label className="block text-sm">
                  Medijska mapa
                  <select
                    disabled={!canReadMedia || folders.isLoading}
                    value={folderId}
                    onChange={(event) => setFolderId(event.target.value)}
                    className="mt-1 min-h-10 w-full rounded-xl border border-[var(--border-subtle)] bg-surface-deep px-2"
                  >
                    <option value="">Sve mape</option>
                    {flattenFolders(folders.data ?? []).map((folder) => (
                      <option key={folder.id} value={folder.id}>
                        {folder.label}
                      </option>
                    ))}
                  </select>
                </label>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={!canReadMedia || !folderId || updatePhotos.isPending}
                  className="w-full"
                  onClick={() => void addWholeFolder()}
                >
                  Dodaj cijelu mapu
                </Button>
                <p className="text-xs text-text-muted">
                  {canReadMedia
                    ? 'Odaberite više slika ili dodajte sve slike izabrane mape.'
                    : 'Pregled zahtijeva media.read. Možete dodati putanju ručno.'}
                </p>
                <ManualPhotoPath onAdd={(path) => void addPaths([path])} />
              </div>
              <div className="flex min-h-[18rem] min-w-0 flex-col gap-3">
                <input
                  type="search"
                  aria-label="Pretraži slike"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Pretraži fajlove…"
                  disabled={!canReadMedia}
                  className="min-h-10 w-full rounded-xl border border-[var(--border-subtle)] bg-surface-deep px-3"
                />
                {folders.isError || assets.isError ? (
                  <p role="alert" className="text-sm text-danger">
                    Medijska biblioteka nije dostupna.
                  </p>
                ) : null}
                {assets.isLoading ? (
                  <p className="py-6 text-sm text-text-muted">Učitavanje…</p>
                ) : canReadMedia ? (
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
                    {(assets.data ?? []).map((asset) => {
                      const selected = picked.includes(asset.originalPath);
                      return (
                        <button
                          key={asset.id}
                          type="button"
                          aria-pressed={selected}
                          onClick={() =>
                            setPicked((current) =>
                              current.includes(asset.originalPath)
                                ? current.filter((path) => path !== asset.originalPath)
                                : [...current, asset.originalPath],
                            )
                          }
                          className={`overflow-hidden rounded-xl border text-left ${selected ? 'border-primary ring-2 ring-primary/40' : 'border-[var(--border-subtle)]'}`}
                        >
                          <img
                            src={mediaUrl(asset.thumbPath ?? asset.originalPath, 'thumb')}
                            alt={asset.filename}
                            className="aspect-square w-full object-cover"
                          />
                          <span className="block truncate p-2 text-xs">
                            {selected ? '✓ ' : ''}
                            {asset.filename}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <div className="flex flex-1 items-center justify-center text-sm text-text-muted">
                    Nema pristupa medijskoj biblioteci; unesite putanju ručno.
                  </div>
                )}
              </div>
            </div>
            <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-subtle)] p-4">
              <span className="text-sm text-text-muted">Odabrano: {picked.length}</span>
              <div className="flex gap-2">
                <Button type="button" variant="outline" onClick={() => setPickerOpen(false)}>
                  Odustani
                </Button>
                <Button
                  type="button"
                  disabled={!picked.length || updatePhotos.isPending}
                  onClick={() => void addPaths(picked)}
                >
                  {updatePhotos.isPending ? 'Dodavanje…' : `Dodaj ${picked.length || ''} slika`}
                </Button>
              </div>
            </footer>
          </section>
        </div>
      ) : null}
    </div>
  );
}

function ManualPhotoPath({ onAdd }: { onAdd: (path: string) => void }) {
  const [path, setPath] = useState('');
  return (
    <form
      className="space-y-2"
      onSubmit={(event) => {
        event.preventDefault();
        if (path.trim()) {
          onAdd(path.trim());
          setPath('');
        }
      }}
    >
      <label className="block text-sm">
        Putanja slike
        <input
          value={path}
          onChange={(event) => setPath(event.target.value)}
          placeholder="originals/image.jpg"
          className="mt-1 min-h-10 w-full rounded-xl border border-[var(--border-subtle)] bg-surface-deep px-2 text-xs"
        />
      </label>
      <Button
        type="submit"
        size="sm"
        variant="outline"
        disabled={!path.trim() || !pathValid(path)}
        className="w-full"
      >
        Dodaj putanju
      </Button>
      {path.trim() && !pathValid(path) ? (
        <span className="text-xs text-danger">Unesite putanju fajla ili http(s) URL.</span>
      ) : null}
    </form>
  );
}

function pathValid(value: string): boolean {
  if (/^(?:originals|uploads|thumbs|medium)\//.test(value)) return true;
  try {
    return ['http:', 'https:'].includes(new URL(value).protocol);
  } catch {
    return false;
  }
}
