'use client';

import { useState, type FormEvent } from 'react';
import type React from 'react';
import { Button } from '../../../components/ui/button';
import { Card } from '../../../components/ui/card';
import { getAuthHeader } from '../../../lib/api';
import { getApiUrl, mediaUrl } from '../../../lib/media';
import type { MediaFolderNode, MediaFolderRecord } from '../../../lib/media-admin-model';

export type MediaAsset = {
  id: string;
  filename: string;
  originalPath: string;
  thumbPath?: string | null;
  mediumPath?: string | null;
  mimeType: string;
  size: number;
  folderId?: string | null;
  tags?: string | null;
  createdAt?: string;
};
export type Page<T> = {
  data: T[];
  meta: { total: number; page: number; limit: number; totalPages: number };
};
export const ASSETS_KEY = ['admin', 'media', 'assets'] as const;
export const FOLDERS_KEY = ['admin', 'media', 'folders'] as const;

export async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${getApiUrl()}${path}`, {
    ...init,
    headers: {
      ...(init?.body && !(init.body instanceof FormData)
        ? { 'Content-Type': 'application/json' }
        : {}),
      ...getAuthHeader(),
      ...(init?.headers as Record<string, string> | undefined),
    },
    cache: 'no-store',
  });
  if (!response.ok) throw new Error(await response.text().catch(() => `Greška ${response.status}`));
  if (response.status === 204) return undefined as T;
  return response.json() as Promise<T>;
}

export function FolderItem({
  folder,
  selectedId,
  depth,
  canManage,
  onSelect,
  onRename,
  onDelete,
}: {
  folder: MediaFolderNode;
  selectedId?: string;
  depth: number;
  canManage: boolean;
  onSelect: (id: string) => void;
  onRename: (id: string, name: string) => Promise<void>;
  onDelete: (folder: MediaFolderNode) => void;
}) {
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(folder.name);
  const [error, setError] = useState('');
  const save = async (event: FormEvent) => {
    event.preventDefault();
    if (!name.trim() || name.trim() === folder.name) {
      setEditing(false);
      return;
    }
    setError('');
    try {
      await onRename(folder.id, name.trim());
      setEditing(false);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Preimenovanje nije uspjelo.');
    }
  };
  return (
    <li>
      <div
        className="flex items-center gap-1"
        style={{ paddingLeft: `${Math.min(depth * 14, 56)}px` }}
      >
        {editing ? (
          <form onSubmit={(event) => void save(event)} className="flex min-w-0 flex-1 gap-1">
            <input
              aria-label={`Naziv mape ${folder.name}`}
              value={name}
              onChange={(event) => setName(event.target.value)}
              className="min-w-0 flex-1 rounded-lg border border-[var(--border-subtle)] bg-surface px-2 py-1 text-sm"
            />
            <Button size="sm" type="submit" disabled={!name.trim()}>
              Sačuvaj
            </Button>
            <Button
              size="sm"
              type="button"
              variant="ghost"
              onClick={() => {
                setName(folder.name);
                setEditing(false);
              }}
            >
              ×
            </Button>
          </form>
        ) : (
          <button
            type="button"
            onClick={() => onSelect(folder.id)}
            aria-current={selectedId === folder.id ? 'page' : undefined}
            className={`flex min-w-0 flex-1 items-center justify-between gap-2 rounded-lg px-3 py-2 text-left text-sm ${selectedId === folder.id ? 'bg-primary/15 text-primary-light' : 'hover:bg-surface-deep'}`}
          >
            <span className="truncate">{folder.name}</span>
            <span className="shrink-0 text-xs text-text-muted">{folder._count?.assets ?? 0}</span>
          </button>
        )}
        {canManage && !editing ? (
          <div className="flex shrink-0">
            <Button
              type="button"
              size="sm"
              variant="ghost"
              aria-label={`Preimenuj ${folder.name}`}
              onClick={() => setEditing(true)}
            >
              ✎
            </Button>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              aria-label={`Obriši mapu ${folder.name}`}
              onClick={() => onDelete(folder)}
            >
              ×
            </Button>
          </div>
        ) : null}
      </div>
      {error ? (
        <p role="alert" className="px-3 text-xs text-danger">
          {error}
        </p>
      ) : null}
      {folder.children.length ? (
        <ul className="space-y-1">
          {folder.children.map((child) => (
            <FolderItem
              key={child.id}
              folder={child}
              selectedId={selectedId}
              depth={depth + 1}
              canManage={canManage}
              onSelect={onSelect}
              onRename={onRename}
              onDelete={onDelete}
            />
          ))}
        </ul>
      ) : null}
    </li>
  );
}

export function EditorModal({
  title,
  close,
  children,
}: {
  title: string;
  close: () => void;
  children: React.ReactNode;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-3">
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="media-editor-title"
        className="max-h-[92dvh] w-full max-w-xl overflow-y-auto rounded-2xl border border-[var(--border-subtle)] bg-background p-5 shadow-2xl"
      >
        <div className="mb-5 flex items-center justify-between gap-3">
          <h2 id="media-editor-title" className="font-display text-xl font-semibold">
            {title}
          </h2>
          <Button variant="ghost" size="sm" onClick={close}>
            Zatvori
          </Button>
        </div>
        {children}
      </section>
    </div>
  );
}

export function FolderPanel({
  folders,
  tree,
  selectedId,
  canUpload,
  canManage,
  onSelect,
  onCreate,
  onRename,
  onDelete,
  isCreating,
}: {
  folders: MediaFolderRecord[];
  tree: MediaFolderNode[];
  selectedId?: string;
  canUpload: boolean;
  canManage: boolean;
  onSelect: (id?: string) => void;
  onCreate: (name: string, parentId?: string) => Promise<void>;
  onRename: (id: string, name: string) => Promise<void>;
  onDelete: (folder: MediaFolderNode) => void;
  isCreating: boolean;
}) {
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!name.trim()) return;
    setError('');
    try {
      await onCreate(name.trim(), selectedId);
      setName('');
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Kreiranje mape nije uspjelo.');
    }
  };
  return (
    <Card className="p-3">
      <h2 className="px-2 py-2 text-sm font-semibold">Mape biblioteke</h2>
      <button
        type="button"
        onClick={() => onSelect(undefined)}
        aria-current={!selectedId ? 'page' : undefined}
        className={`mb-1 flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm ${!selectedId ? 'bg-primary/15 text-primary-light' : 'hover:bg-surface-deep'}`}
      >
        <span>Svi mediji</span>
        <span className="text-xs text-text-muted">
          {folders.reduce((sum, folder) => sum + (folder._count?.assets ?? 0), 0)}
        </span>
      </button>
      <ul className="space-y-1">
        {tree.map((folder) => (
          <FolderItem
            key={folder.id}
            folder={folder}
            selectedId={selectedId}
            depth={0}
            canManage={canManage}
            onSelect={onSelect}
            onRename={onRename}
            onDelete={onDelete}
          />
        ))}
      </ul>
      {canUpload ? (
        <form
          onSubmit={(event) => void submit(event)}
          className="mt-3 flex gap-2 border-t border-[var(--border-subtle)] pt-3"
        >
          <input
            aria-label="Naziv nove mape"
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder={selectedId ? 'Nova podmapa…' : 'Nova mapa…'}
            className="min-w-0 flex-1 rounded-lg border border-[var(--border-subtle)] bg-surface-deep px-2 py-2 text-sm"
          />
          <Button type="submit" size="sm" disabled={!name.trim() || isCreating}>
            {isCreating ? '…' : 'Dodaj'}
          </Button>
        </form>
      ) : null}
      {error ? (
        <p role="alert" className="mt-2 text-xs text-danger">
          {error}
        </p>
      ) : null}
    </Card>
  );
}

export function MediaEditForm({
  asset,
  folders,
  saving,
  error,
  onSave,
}: {
  asset: MediaAsset;
  folders: MediaFolderRecord[];
  saving: boolean;
  error?: string;
  onSave: (values: { filename: string; tags: string; folderId: string | null }) => void;
}) {
  const [filename, setFilename] = useState(asset.filename);
  const [tags, setTags] = useState(asset.tags ?? '');
  const [folderId, setFolderId] = useState(asset.folderId ?? '');
  const submit = (event: FormEvent) => {
    event.preventDefault();
    onSave({ filename: filename.trim(), tags: tags.trim(), folderId: folderId || null });
  };
  return (
    <form className="space-y-4" onSubmit={submit}>
      <div className="grid grid-cols-3 gap-2">
        {(['thumb', 'medium', 'original'] as const).map((size) => {
          const path =
            size === 'thumb'
              ? (asset.thumbPath ?? asset.originalPath)
              : size === 'medium'
                ? (asset.mediumPath ?? asset.originalPath)
                : asset.originalPath;
          return (
            <div key={size}>
              <img
                src={mediaUrl(path, size)}
                alt=""
                className="aspect-square w-full rounded-lg object-cover"
              />
              <p className="mt-1 text-center text-xs text-text-muted">{size}</p>
            </div>
          );
        })}
      </div>
      <label className="block text-sm">
        Naziv fajla
        <input
          required
          value={filename}
          onChange={(event) => setFilename(event.target.value)}
          disabled={saving}
          className="mt-1 min-h-10 w-full rounded-xl border border-[var(--border-subtle)] bg-surface-deep px-3"
        />
      </label>
      <label className="block text-sm">
        Oznake
        <input
          value={tags}
          onChange={(event) => setTags(event.target.value)}
          placeholder="logo, grb, tim…"
          disabled={saving}
          className="mt-1 min-h-10 w-full rounded-xl border border-[var(--border-subtle)] bg-surface-deep px-3"
        />
      </label>
      <label className="block text-sm">
        Mapa
        <select
          value={folderId}
          onChange={(event) => setFolderId(event.target.value)}
          disabled={saving}
          className="mt-1 min-h-10 w-full rounded-xl border border-[var(--border-subtle)] bg-surface-deep px-3"
        >
          <option value="">Bez mape</option>
          {folders.map((folder) => (
            <option key={folder.id} value={folder.id}>
              {folder.name}
            </option>
          ))}
        </select>
      </label>
      {error ? (
        <p role="alert" className="text-sm text-danger">
          Izmjena nije sačuvana: {error}
        </p>
      ) : null}
      <div className="flex justify-end">
        <Button type="submit" disabled={!filename.trim() || saving}>
          {saving ? 'Spremanje…' : 'Sačuvaj izmjene'}
        </Button>
      </div>
    </form>
  );
}
