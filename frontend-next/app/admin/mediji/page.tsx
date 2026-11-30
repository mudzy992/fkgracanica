'use client';

import { useEffect, useMemo, useRef, useState, type ChangeEvent, type DragEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Button } from '../../../components/ui/button';
import { Card } from '../../../components/ui/card';
import { useAuth } from '../../../lib/auth';
import { mediaUrl } from '../../../lib/media';
import { hasPermission } from '../../../lib/permissions';
import {
  buildMediaFolderTree,
  formatMediaSize,
  mediaQueryString,
  type MediaFolderNode,
  type MediaFolderRecord,
} from '../../../lib/media-admin-model';
import {
  api,
  ASSETS_KEY,
  EditorModal,
  FOLDERS_KEY,
  FolderPanel,
  MediaEditForm,
  type MediaAsset,
  type Page,
} from '../../../components/admin/media/MediaLibraryParts';

export default function MedijiAdminPage() {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const canManage = hasPermission(user?.permissions, 'media.manage');
  const canUpload = canManage || hasPermission(user?.permissions, 'media.upload');
  const canRead = canManage || hasPermission(user?.permissions, 'media.read');
  const [folderId, setFolderId] = useState<string>();
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [page, setPage] = useState(1);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [selectionMode, setSelectionMode] = useState(false);
  const [editAsset, setEditAsset] = useState<MediaAsset | null>(null);
  const [replaceId, setReplaceId] = useState<string | null>(null);
  const [targetFolder, setTargetFolder] = useState('');
  const [uploadFiles, setUploadFiles] = useState<File[]>([]);
  const [uploadReport, setUploadReport] = useState<{
    done: number;
    total: number;
    error?: string;
  } | null>(null);
  const [actionError, setActionError] = useState('');
  const uploadInput = useRef<HTMLInputElement>(null);
  const replaceInput = useRef<HTMLInputElement>(null);
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(search.trim());
      setPage(1);
    }, 300);
    return () => window.clearTimeout(timer);
  }, [search]);

  const folderQuery = useQuery({
    queryKey: FOLDERS_KEY,
    enabled: canRead,
    queryFn: () => api<MediaFolderRecord[]>('/media/folders'),
  });
  const folders = folderQuery.data ?? [];
  const folderTree = useMemo(() => buildMediaFolderTree(folders), [folders]);
  const queryString = mediaQueryString({
    page,
    limit: 24,
    folderId: debouncedSearch ? undefined : folderId,
    search: debouncedSearch,
  });
  const assetsQuery = useQuery({
    queryKey: [...ASSETS_KEY, folderId, page, debouncedSearch],
    enabled: canRead,
    queryFn: () => api<Page<MediaAsset>>(`/media/assets?${queryString}`),
  });
  const assets = assetsQuery.data?.data ?? [];
  const meta = assetsQuery.data?.meta;
  const selectedVisible = assets.filter((asset) => selectedIds.includes(asset.id)).length;
  const selectedAll = assets.length > 0 && selectedVisible === assets.length;

  const createFolder = useMutation({
    mutationFn: ({ name, parentId }: { name: string; parentId?: string }) =>
      api<MediaFolderRecord>('/media/folders', {
        method: 'POST',
        body: JSON.stringify({ name, parentId }),
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: FOLDERS_KEY });
    },
  });
  const renameFolder = useMutation({
    mutationFn: ({ id, name }: { id: string; name: string }) =>
      api<MediaFolderRecord>(`/media/folders/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ name }),
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: FOLDERS_KEY });
    },
  });
  const deleteFolder = useMutation({
    mutationFn: (id: string) => api(`/media/folders/${id}`, { method: 'DELETE' }),
    onSuccess: async (_, id) => {
      if (folderId === id) setFolderId(undefined);
      await queryClient.invalidateQueries({ queryKey: FOLDERS_KEY });
    },
  });
  const deleteAsset = useMutation({
    mutationFn: (id: string) => api(`/media/assets/${id}`, { method: 'DELETE' }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ASSETS_KEY });
      await queryClient.invalidateQueries({ queryKey: FOLDERS_KEY });
    },
  });
  const updateAsset = useMutation({
    mutationFn: ({
      id,
      ...body
    }: {
      id: string;
      filename?: string;
      tags?: string;
      folderId?: string | null;
    }) => api<MediaAsset>(`/media/assets/${id}`, { method: 'PATCH', body: JSON.stringify(body) }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ASSETS_KEY });
      await queryClient.invalidateQueries({ queryKey: FOLDERS_KEY });
      setEditAsset(null);
    },
  });
  const replaceAsset = useMutation({
    mutationFn: ({ id, file }: { id: string; file: File }) => {
      const form = new FormData();
      form.append('file', file);
      return api<MediaAsset>(`/media/assets/${id}/replace`, { method: 'POST', body: form });
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ASSETS_KEY });
      setReplaceId(null);
    },
  });
  const uploadMutation = useMutation({
    mutationFn: async ({ files, targetFolderId }: { files: File[]; targetFolderId: string }) => {
      const failedFiles: File[] = [];
      const errors: string[] = [];
      let attempted = 0;
      for (const file of files) {
        const form = new FormData();
        form.append('file', file);
        form.append('folderId', targetFolderId);
        try {
          await api<MediaAsset>('/media/upload', { method: 'POST', body: form });
        } catch (error) {
          failedFiles.push(file);
          errors.push(`${file.name}: ${error instanceof Error ? error.message : 'greška uploada'}`);
        }
        attempted += 1;
        setUploadReport({ done: attempted, total: files.length });
      }
      return { failedFiles, total: files.length, errors };
    },
    onSuccess: async ({ failedFiles, total, errors }) => {
      setUploadFiles(failedFiles);
      setUploadReport({
        done: total - failedFiles.length,
        total,
        error: errors.length ? errors.join(' · ') : undefined,
      });
      await queryClient.invalidateQueries({ queryKey: ASSETS_KEY });
      await queryClient.invalidateQueries({ queryKey: FOLDERS_KEY });
    },
    onError: (error) =>
      setUploadReport((current) => ({
        done: current?.done ?? 0,
        total: current?.total ?? 0,
        error: error.message,
      })),
    onSettled: async () => {
      await queryClient.invalidateQueries({ queryKey: ASSETS_KEY });
      await queryClient.invalidateQueries({ queryKey: FOLDERS_KEY });
    },
  });

  const chooseFolder = (id?: string) => {
    setFolderId(id);
    setPage(1);
    setSelectedIds([]);
  };
  const toggleSelected = (id: string) =>
    setSelectedIds((current) =>
      current.includes(id) ? current.filter((item) => item !== id) : [...current, id],
    );
  const toggleAllVisible = () =>
    setSelectedIds((current) =>
      selectedAll
        ? current.filter((id) => !assets.some((asset) => asset.id === id))
        : [...new Set([...current, ...assets.map((asset) => asset.id)])],
    );
  const askDeleteFolder = async (folder: MediaFolderNode) => {
    if (!window.confirm(`Obrisati mapu „${folder.name}”? Mapa mora biti prazna.`)) return;
    setActionError('');
    try {
      await deleteFolder.mutateAsync(folder.id);
    } catch (error) {
      setActionError(error instanceof Error ? error.message : 'Brisanje mape nije uspjelo.');
    }
  };
  const askDeleteAsset = async (asset: MediaAsset) => {
    if (!window.confirm(`Trajno obrisati ${asset.filename}?`)) return;
    setActionError('');
    try {
      await deleteAsset.mutateAsync(asset.id);
      setSelectedIds((current) => current.filter((id) => id !== asset.id));
    } catch (error) {
      setActionError(error instanceof Error ? error.message : 'Brisanje nije uspjelo.');
    }
  };
  const copyUrl = async (asset: MediaAsset) => {
    const url = mediaUrl(asset.originalPath, 'original') ?? asset.originalPath;
    try {
      await navigator.clipboard.writeText(new URL(url, window.location.origin).toString());
      setActionError('URL je kopiran u clipboard.');
    } catch {
      setActionError(`URL: ${url}`);
    }
    window.setTimeout(() => setActionError(''), 3000);
  };
  const startUpload = () => {
    if (!folderId) {
      setActionError('Odaberite mapu prije uploada.');
      return;
    }
    if (!uploadFiles.length) return;
    setUploadReport({ done: 0, total: uploadFiles.length });
    uploadMutation.mutate({ files: uploadFiles, targetFolderId: folderId });
  };
  const moveSelected = async () => {
    if (!canManage || !targetFolder || !selectedIds.length) return;
    setActionError('');
    try {
      for (const id of selectedIds) await updateAsset.mutateAsync({ id, folderId: targetFolder });
      setSelectedIds([]);
      setSelectionMode(false);
      setTargetFolder('');
    } catch (error) {
      setActionError(error instanceof Error ? error.message : 'Premještanje nije uspjelo.');
    }
  };
  const deleteSelected = async () => {
    if (
      !selectedIds.length ||
      !window.confirm(`Trajno obrisati ${selectedIds.length} odabranih medija?`)
    )
      return;
    setActionError('');
    try {
      for (const id of selectedIds) await deleteAsset.mutateAsync(id);
      setSelectedIds([]);
      setSelectionMode(false);
    } catch (error) {
      setActionError(error instanceof Error ? error.message : 'Grupno brisanje nije uspjelo.');
    }
  };
  const handleUploadFiles = (files: FileList | null) => {
    if (!files?.length) return;
    setUploadFiles(Array.from(files));
    setUploadReport(null);
    setActionError('');
  };
  const onUploadInput = (event: ChangeEvent<HTMLInputElement>) => {
    handleUploadFiles(event.target.files);
    event.target.value = '';
  };
  const onDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    handleUploadFiles(event.dataTransfer.files);
  };
  const onReplaceInput = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file && replaceId) replaceAsset.mutate({ id: replaceId, file });
    event.target.value = '';
  };

  if (!canRead)
    return (
      <div className="mx-auto max-w-3xl">
        <Card className="p-8 text-center">
          <h1 className="font-display text-xl font-bold">Pristup biblioteci nije dostupan</h1>
          <p className="mt-2 text-sm text-text-muted">
            Za pregled je potrebna dozvola media.read ili media.manage.
          </p>
        </Card>
      </div>
    );

  return (
    <div className="mx-auto max-w-7xl space-y-5">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold">Medijska biblioteka</h1>
          <p className="mt-1 text-sm text-text-muted">
            Organizujte slike po mapama, dodajte fajlove i uređujte metapodatke.
          </p>
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              void folderQuery.refetch();
              void assetsQuery.refetch();
            }}
            disabled={folderQuery.isFetching || assetsQuery.isFetching}
          >
            {folderQuery.isFetching || assetsQuery.isFetching ? 'Učitavanje…' : 'Osvježi'}
          </Button>
          {canUpload ? (
            <Button
              size="sm"
              onClick={() => uploadInput.current?.click()}
              disabled={!folderId || uploadMutation.isPending}
              title={!folderId ? 'Prvo odaberite mapu' : undefined}
            >
              Dodaj medije
            </Button>
          ) : null}
        </div>
      </header>
      {actionError ? (
        <p
          role="status"
          aria-live="polite"
          className="rounded-xl border border-[var(--border-subtle)] bg-surface-deep px-4 py-3 text-sm"
        >
          {actionError}
        </p>
      ) : null}
      <div className="grid items-start gap-4 lg:grid-cols-[260px_minmax(0,1fr)]">
        <aside className="space-y-3">
          <FolderPanel
            folders={folders}
            tree={folderTree}
            selectedId={folderId}
            canUpload={canUpload}
            canManage={canManage}
            onSelect={chooseFolder}
            onCreate={async (name, parentId) => {
              await createFolder.mutateAsync({ name, parentId });
            }}
            onRename={async (id, name) => {
              await renameFolder.mutateAsync({ id, name });
            }}
            onDelete={(folder) => void askDeleteFolder(folder)}
            isCreating={createFolder.isPending}
          />
          {folderQuery.isError ? (
            <Card className="p-3">
              <p role="alert" className="text-xs text-danger">
                Mape nije moguće učitati.
              </p>
              <Button
                size="sm"
                variant="outline"
                className="mt-2"
                onClick={() => void folderQuery.refetch()}
              >
                Pokušaj ponovo
              </Button>
            </Card>
          ) : null}
        </aside>
        <section aria-label="Mediji" className="min-w-0 space-y-4">
          <Card className="space-y-3 p-4">
            <div className="flex flex-wrap items-end gap-3">
              <label className="min-w-[220px] flex-1 text-sm">
                Pretraži biblioteku
                <input
                  type="search"
                  value={search}
                  onChange={(event) => {
                    setSearch(event.target.value);
                    setSelectedIds([]);
                  }}
                  placeholder="Naziv fajla, oznaka ili putanja…"
                  className="mt-1 min-h-10 w-full rounded-xl border border-[var(--border-subtle)] bg-surface-deep px-3 text-sm"
                />
              </label>
              <label className="flex items-center gap-2 pb-2 text-sm">
                <input
                  type="checkbox"
                  checked={selectionMode}
                  onChange={(event) => {
                    setSelectionMode(event.target.checked);
                    if (!event.target.checked) setSelectedIds([]);
                  }}
                  disabled={!canManage}
                />
                Odabir više
              </label>
              {selectionMode && assets.length ? (
                <Button size="sm" variant="outline" onClick={toggleAllVisible}>
                  {selectedAll ? 'Poništi vidljive' : `Odaberi vidljive (${assets.length})`}
                </Button>
              ) : null}
              <span className="pb-2 text-xs text-text-muted">{meta?.total ?? 0} medija</span>
            </div>
            {debouncedSearch ? (
              <p className="text-xs text-text-muted">
                Globalna pretraga: „{debouncedSearch}” · upload ide u trenutno odabranu mapu.
              </p>
            ) : (
              <p className="text-xs text-text-muted">
                {folderId
                  ? `Prikaz mape: ${folders.find((folder) => folder.id === folderId)?.name ?? '—'}.`
                  : 'Prikaz svih medija.'}{' '}
                Upload je omogućen kada je odabrana mapa.
              </p>
            )}
          </Card>
          {canUpload ? (
            <div
              onDragOver={(event) => event.preventDefault()}
              onDrop={onDrop}
              className="rounded-2xl border border-dashed border-primary/40 bg-primary/5 p-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-medium">Prevucite slike ovdje ili odaberite fajlove</p>
                  <p className="mt-1 text-xs text-text-muted">
                    Više fajlova · JPEG, PNG, WebP i formati koje prihvata server. Odaberite mapu
                    prije uploada.
                  </p>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={!folderId || uploadMutation.isPending}
                  onClick={() => uploadInput.current?.click()}
                >
                  Odaberi fajlove
                </Button>
              </div>
              {uploadFiles.length && !uploadMutation.isPending ? (
                <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-surface p-3">
                  <span className="text-sm">
                    Odabrano {uploadFiles.length} fajlova ·{' '}
                    {formatMediaSize(uploadFiles.reduce((sum, file) => sum + file.size, 0))}
                  </span>
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        setUploadFiles([]);
                        setUploadReport(null);
                      }}
                    >
                      Odbaci
                    </Button>
                    <Button size="sm" onClick={startUpload} disabled={!folderId}>
                      Upload u mapu
                    </Button>
                  </div>
                </div>
              ) : null}
              {uploadReport ? (
                <div className="mt-3" aria-live="polite">
                  <div className="flex justify-between text-xs">
                    <span>
                      {uploadReport.error
                        ? 'Upload je zaustavljen'
                        : uploadMutation.isPending
                          ? 'Upload u toku'
                          : 'Upload završen'}
                    </span>
                    <span>
                      {uploadReport.done}/{uploadReport.total}
                    </span>
                  </div>
                  <div className="mt-1 h-2 overflow-hidden rounded-full bg-surface-deep">
                    <div
                      className={`h-full ${uploadReport.error ? 'bg-danger' : 'bg-primary'}`}
                      style={{
                        width: `${uploadReport.total ? Math.round((uploadReport.done / uploadReport.total) * 100) : 0}%`,
                      }}
                    />
                  </div>
                  {uploadReport.error ? (
                    <p role="alert" className="mt-2 text-xs text-danger">
                      {uploadReport.error}. Uspješno preneseni fajlovi su sačuvani; ponovite
                      preostale.
                    </p>
                  ) : null}
                  {!uploadMutation.isPending ? (
                    <button
                      type="button"
                      className="mt-2 text-xs underline"
                      onClick={() => setUploadReport(null)}
                    >
                      Sakrij izvještaj
                    </button>
                  ) : null}
                </div>
              ) : null}
            </div>
          ) : null}
          {selectionMode && selectedIds.length ? (
            <Card className="flex flex-wrap items-center gap-2 p-3">
              <span className="mr-auto text-sm font-medium">{selectedIds.length} odabrano</span>
              {canManage ? (
                <>
                  <label className="sr-only" htmlFor="media-bulk-folder">
                    Premjesti u mapu
                  </label>
                  <select
                    id="media-bulk-folder"
                    value={targetFolder}
                    onChange={(event) => setTargetFolder(event.target.value)}
                    className="min-h-9 rounded-lg border border-[var(--border-subtle)] bg-surface px-2 text-sm"
                  >
                    <option value="">Premjesti u…</option>
                    {folders.map((folder) => (
                      <option key={folder.id} value={folder.id}>
                        {folder.name}
                      </option>
                    ))}
                  </select>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => void moveSelected()}
                    disabled={!targetFolder || updateAsset.isPending}
                  >
                    Premjesti
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => void deleteSelected()}
                    disabled={deleteAsset.isPending}
                  >
                    Obriši odabrane
                  </Button>
                </>
              ) : null}
              <Button
                size="sm"
                variant="ghost"
                onClick={() => {
                  setSelectedIds([]);
                  setSelectionMode(false);
                }}
              >
                Poništi
              </Button>
            </Card>
          ) : null}
          {assetsQuery.isLoading ? (
            <div aria-busy="true" className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
              {Array.from({ length: 8 }).map((_, index) => (
                <div
                  key={index}
                  className="aspect-square animate-pulse rounded-xl bg-surface-deep"
                />
              ))}
            </div>
          ) : assetsQuery.isError ? (
            <Card className="p-8 text-center">
              <p role="alert" className="text-sm text-danger">
                Učitavanje medija nije uspjelo.
              </p>
              <Button
                className="mt-3"
                size="sm"
                variant="outline"
                onClick={() => void assetsQuery.refetch()}
              >
                Pokušaj ponovo
              </Button>
            </Card>
          ) : (
            <>
              <div
                aria-busy={assetsQuery.isFetching || undefined}
                className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4"
              >
                {assets.map((asset) => (
                  <Card
                    key={asset.id}
                    className={`overflow-hidden ${selectedIds.includes(asset.id) ? 'ring-2 ring-primary' : ''}`}
                  >
                    <button
                      type="button"
                      className="block w-full bg-surface-deep"
                      onClick={() =>
                        selectionMode
                          ? toggleSelected(asset.id)
                          : canManage
                            ? setEditAsset(asset)
                            : undefined
                      }
                      disabled={!selectionMode && !canManage}
                      aria-label={
                        selectionMode
                          ? `${selectedIds.includes(asset.id) ? 'Poništi odabir' : 'Odaberi'} ${asset.filename}`
                          : `Otvori ${asset.filename}`
                      }
                    >
                      <img
                        src={mediaUrl(asset.thumbPath ?? asset.originalPath, 'thumb')}
                        alt={asset.filename}
                        className="aspect-square w-full object-cover"
                        loading="lazy"
                      />
                    </button>
                    <div className="space-y-2 p-3">
                      <div>
                        <p className="truncate text-sm font-medium" title={asset.filename}>
                          {asset.filename}
                        </p>
                        <p className="mt-1 text-xs text-text-muted">
                          {formatMediaSize(asset.size)} · {asset.mimeType}
                        </p>
                      </div>
                      <div className="flex flex-wrap gap-1">
                        <Button
                          size="sm"
                          variant="outline"
                          className="h-8 flex-1"
                          onClick={() => void copyUrl(asset)}
                        >
                          Kopiraj URL
                        </Button>
                        {canManage ? (
                          <Button
                            size="sm"
                            variant="outline"
                            className="h-8"
                            onClick={() => setEditAsset(asset)}
                          >
                            Uredi
                          </Button>
                        ) : null}
                        {canManage ? (
                          <Button
                            size="sm"
                            variant="ghost"
                            className="h-8 text-danger"
                            onClick={() => void askDeleteAsset(asset)}
                          >
                            Obriši
                          </Button>
                        ) : null}
                        {canManage ? (
                          <Button
                            size="sm"
                            variant="ghost"
                            className="h-8"
                            onClick={() => {
                              setReplaceId(asset.id);
                              replaceInput.current?.click();
                            }}
                          >
                            Zamijeni
                          </Button>
                        ) : null}
                      </div>
                    </div>
                  </Card>
                ))}
              </div>
              {!assets.length ? (
                <Card className="p-10 text-center">
                  <p className="font-medium">
                    {debouncedSearch ? 'Nema rezultata pretrage.' : 'Ova biblioteka je prazna.'}
                  </p>
                  <p className="mt-1 text-sm text-text-muted">
                    {!folderId && canUpload
                      ? 'Odaberite ili kreirajte mapu, zatim dodajte slike.'
                      : 'Dodajte medije ili promijenite pretragu.'}
                  </p>
                </Card>
              ) : null}
              {meta ? (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--border-subtle)] px-4 py-3 text-sm">
                  <span className="text-text-muted">
                    {meta.total} medija · stranica {meta.page} od {meta.totalPages}
                  </span>
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={page <= 1 || assetsQuery.isFetching}
                      onClick={() => setPage((current) => current - 1)}
                    >
                      Prethodna
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={page >= meta.totalPages || assetsQuery.isFetching}
                      onClick={() => setPage((current) => current + 1)}
                    >
                      Sljedeća
                    </Button>
                  </div>
                </div>
              ) : null}
            </>
          )}
        </section>
      </div>
      <input
        ref={uploadInput}
        type="file"
        accept="image/*"
        multiple
        className="hidden"
        onChange={onUploadInput}
      />
      <input
        ref={replaceInput}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={onReplaceInput}
      />
      {editAsset ? (
        <EditorModal
          title="Uredi medij"
          close={() => {
            if (!updateAsset.isPending) {
              updateAsset.reset();
              setEditAsset(null);
            }
          }}
        >
          <MediaEditForm
            asset={editAsset}
            folders={folders}
            saving={updateAsset.isPending}
            error={updateAsset.error?.message}
            onSave={(values) => updateAsset.mutate({ id: editAsset.id, ...values })}
          />
        </EditorModal>
      ) : null}
      {replaceAsset.error ? (
        <div
          role="alert"
          className="fixed bottom-4 right-4 z-50 max-w-md rounded-xl border border-danger/30 bg-background p-4 text-sm text-danger"
        >
          Zamjena fajla nije uspjela: {replaceAsset.error.message}
          <Button variant="ghost" size="sm" className="ml-2" onClick={() => replaceAsset.reset()}>
            Zatvori
          </Button>
        </div>
      ) : null}
      {replaceAsset.isPending ? (
        <div
          role="status"
          className="fixed bottom-4 right-4 z-50 rounded-xl bg-background p-4 text-sm shadow-xl"
        >
          Zamjena medija u toku…
        </div>
      ) : null}
    </div>
  );
}
