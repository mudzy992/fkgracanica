'use client';

import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Button } from '../../../components/ui/button';
import { Card } from '../../../components/ui/card';
import { getAuthHeader } from '../../../lib/api';
import { useAuth } from '../../../lib/auth';
import { getApiUrl } from '../../../lib/media';
import { hasPermission } from '../../../lib/permissions';
import {
  formatReleaseSize,
  MAX_APK_SIZE_BYTES,
  releaseStatusLabel,
  validReleaseDraft,
  type AppRelease,
  type UploadedApk,
} from '../../../lib/app-releases-admin-model';

async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const isForm = typeof FormData !== 'undefined' && init?.body instanceof FormData;
  const response = await fetch(`${getApiUrl()}${path}`, {
    ...init,
    headers: {
      ...(!isForm && init?.body ? { 'Content-Type': 'application/json' } : {}),
      ...getAuthHeader(),
    },
    cache: 'no-store',
  });
  const body = await response.text();
  if (!response.ok) throw new Error(body || `Greška ${response.status}`);
  return (body ? JSON.parse(body) : null) as T;
}
function message(error: unknown, fallback: string) {
  return error instanceof Error ? error.message : fallback;
}
function Alert({ children }: { children: React.ReactNode }) {
  return (
    <p
      role="alert"
      className="rounded-xl border border-danger/30 bg-danger/10 p-3 text-sm text-danger"
    >
      {children}
    </p>
  );
}
function displayDate(value: string | null) {
  return value ? new Date(value).toLocaleString('bs-BA') : '—';
}

function CreateRelease({ onCreated }: { onCreated: () => Promise<void> }) {
  const [file, setFile] = useState<File | null>(null);
  const [apk, setApk] = useState<UploadedApk | null>(null);
  const [version, setVersion] = useState('');
  const [versionCode, setVersionCode] = useState('1');
  const [minCode, setMinCode] = useState('1');
  const [notes, setNotes] = useState('');
  const [forceUpdate, setForceUpdate] = useState(false);
  const [error, setError] = useState('');
  const [uploading, setUploading] = useState(false);
  const upload = async () => {
    if (!file) return;
    setError('');
    setUploading(true);
    try {
      const form = new FormData();
      form.append('file', file);
      setApk(await api<UploadedApk>('/app-releases/upload', { method: 'POST', body: form }));
    } catch (reason) {
      setError(message(reason, 'Upload APK-a nije uspio.'));
    } finally {
      setUploading(false);
    }
  };
  const create = useMutation({
    mutationFn: () =>
      api<AppRelease>('/app-releases', {
        method: 'POST',
        body: JSON.stringify({
          version: version.trim(),
          versionCode: Number(versionCode),
          minSupportedVersionCode: Number(minCode),
          forceUpdate,
          ...apk,
          releaseNotes: notes.trim() || undefined,
        }),
      }),
    onSuccess: async () => {
      setFile(null);
      setApk(null);
      setVersion('');
      setVersionCode('1');
      setMinCode('1');
      setNotes('');
      setForceUpdate(false);
      setError('');
      await onCreated();
    },
    onError: (reason) => setError(message(reason, 'Kreiranje izdanja nije uspjelo.')),
  });
  const chooseFile = (next: File | null) => {
    setFile(next);
    setApk(null);
    setError(
      next && !next.name.toLowerCase().endsWith('.apk')
        ? 'Odaberite APK datoteku.'
        : next && next.size > MAX_APK_SIZE_BYTES
          ? 'APK prelazi maksimalnu veličinu od 200 MB.'
          : '',
    );
  };
  const validFile =
    !!file &&
    file.name.toLowerCase().endsWith('.apk') &&
    file.size > 0 &&
    file.size <= MAX_APK_SIZE_BYTES;
  const canCreate = validReleaseDraft({
    version,
    versionCode,
    minSupportedVersionCode: minCode,
    apk,
  });
  return (
    <Card className="space-y-4 p-4">
      <div>
        <h2 className="font-semibold">Novo Android izdanje</h2>
        <p className="mt-1 text-sm text-text-muted">
          APK se provjerava i čuva preko postojećeg upload endpointa (maksimalno 200 MB).
        </p>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block text-sm sm:col-span-2">
          APK datoteka
          <input
            type="file"
            accept=".apk,application/vnd.android.package-archive"
            onChange={(event) => chooseFile(event.target.files?.[0] ?? null)}
            className="mt-1 block min-h-10 w-full rounded-xl border border-[var(--border-subtle)] bg-surface-deep p-2"
          />
        </label>
        <div className="flex items-center gap-2">
          <Button
            size="sm"
            variant="outline"
            disabled={!validFile || uploading}
            onClick={() => void upload()}
          >
            {uploading ? 'Upload u toku…' : apk ? 'Ponovo učitaj APK' : 'Učitaj APK'}
          </Button>
          {file ? (
            <span className="text-xs text-text-muted">
              {file.name} · {formatReleaseSize(file.size)}
            </span>
          ) : null}
        </div>
        {apk ? (
          <p role="status" className="self-center text-xs text-emerald-500">
            SHA-256 {apk.apkSha256.slice(0, 16)}… · {formatReleaseSize(apk.apkSizeBytes)}
          </p>
        ) : null}
        <label className="block text-sm">
          Verzija
          <input
            value={version}
            onChange={(event) => setVersion(event.target.value)}
            maxLength={40}
            placeholder="npr. 1.2.0"
            className="mt-1 min-h-10 w-full rounded-xl border border-[var(--border-subtle)] bg-surface-deep px-3"
          />
        </label>
        <label className="block text-sm">
          Version code
          <input
            type="number"
            min="1"
            step="1"
            value={versionCode}
            onChange={(event) => setVersionCode(event.target.value)}
            className="mt-1 min-h-10 w-full rounded-xl border border-[var(--border-subtle)] bg-surface-deep px-3"
          />
        </label>
        <label className="block text-sm">
          Minimalni podržani version code
          <input
            type="number"
            min="1"
            step="1"
            value={minCode}
            onChange={(event) => setMinCode(event.target.value)}
            className="mt-1 min-h-10 w-full rounded-xl border border-[var(--border-subtle)] bg-surface-deep px-3"
          />
        </label>
        <label className="block text-sm sm:col-span-2">
          Napomene izdanja
          <textarea
            rows={3}
            maxLength={5000}
            value={notes}
            onChange={(event) => setNotes(event.target.value)}
            className="mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-surface-deep p-3"
          />
        </label>
        <label className="flex items-center gap-2 text-sm sm:col-span-2">
          <input
            type="checkbox"
            checked={forceUpdate}
            onChange={(event) => setForceUpdate(event.target.checked)}
          />
          Obavezno ažuriranje
        </label>
      </div>
      {error ? <Alert>{error}</Alert> : null}
      <Button disabled={!canCreate || create.isPending} onClick={() => create.mutate()}>
        {create.isPending ? 'Kreiranje…' : 'Kreiraj nacrt'}
      </Button>
    </Card>
  );
}

export function AppReleasesAdmin() {
  const { user } = useAuth();
  const client = useQueryClient();
  const allowed = hasPermission(user?.permissions, 'app-releases.manage');
  const releases = useQuery({
    queryKey: ['app-releases'],
    enabled: allowed,
    queryFn: () => api<AppRelease[]>('/app-releases'),
  });
  const publish = useMutation({
    mutationFn: (id: string) =>
      api<AppRelease>(`/app-releases/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        body: JSON.stringify({ status: 'PUBLISHED' }),
      }),
    onSuccess: async () => client.invalidateQueries({ queryKey: ['app-releases'] }),
  });
  if (!allowed)
    return (
      <Card className="mx-auto max-w-3xl p-8 text-center">
        <h1 className="font-display text-xl font-bold">Pristup nije dozvoljen</h1>
        <p className="mt-2 text-sm text-text-muted">Potrebna je dozvola app-releases.manage.</p>
      </Card>
    );
  return (
    <main className="mx-auto max-w-7xl space-y-5">
      <header>
        <h1 className="font-display text-2xl font-bold">Android izdanja aplikacije</h1>
        <p className="mt-1 text-sm text-text-muted">
          Učitajte APK, kreirajte nacrt i objavite izdanje za mobilnu aplikaciju.
        </p>
      </header>
      <CreateRelease
        onCreated={async () => {
          await client.invalidateQueries({ queryKey: ['app-releases'] });
        }}
      />
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-semibold">Historija izdanja</h2>
          <Button
            size="sm"
            variant="outline"
            disabled={releases.isFetching}
            onClick={() => void releases.refetch()}
          >
            Osvježi
          </Button>
        </div>
        {releases.error ? <Alert>{message(releases.error, 'Izdanja nisu učitana.')}</Alert> : null}
        {publish.error ? <Alert>{message(publish.error, 'Objava nije uspjela.')}</Alert> : null}
        {releases.isLoading ? (
          <p aria-busy="true" className="p-8 text-center text-sm text-text-muted">
            Učitavanje izdanja…
          </p>
        ) : releases.data ? (
          <Card className="overflow-x-auto">
            <table className="w-full min-w-[900px] text-left text-sm">
              <thead className="bg-surface/50 text-xs text-text-muted">
                <tr>
                  <th className="p-3">Verzija</th>
                  <th className="p-3">Code</th>
                  <th className="p-3">Minimum</th>
                  <th className="p-3">APK</th>
                  <th className="p-3">Status</th>
                  <th className="p-3">Objavljeno</th>
                  <th className="p-3 text-right">Akcije</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {releases.data.map((row) => (
                  <tr key={row.id}>
                    <td className="p-3 font-medium">
                      {row.version}
                      {row.forceUpdate ? (
                        <span className="ml-2 rounded-full bg-danger/10 px-2 py-1 text-[10px] text-danger">
                          Obavezno
                        </span>
                      ) : null}
                    </td>
                    <td className="p-3">{row.versionCode}</td>
                    <td className="p-3">{row.minSupportedVersionCode}</td>
                    <td className="p-3">{formatReleaseSize(row.apkSizeBytes)}</td>
                    <td className="p-3">
                      <span
                        className={`rounded-full px-2 py-1 text-xs ${row.status === 'PUBLISHED' ? 'bg-emerald-500/15 text-emerald-500' : row.status === 'RETIRED' ? 'bg-surface-deep text-text-muted' : 'bg-amber-500/15 text-amber-500'}`}
                      >
                        {releaseStatusLabel(row.status)}
                      </span>
                    </td>
                    <td className="p-3">{displayDate(row.publishedAt)}</td>
                    <td className="p-3 text-right">
                      {row.status === 'DRAFT' ? (
                        <Button
                          size="sm"
                          disabled={publish.isPending}
                          onClick={() => {
                            if (
                              window.confirm(
                                `Objaviti verziju ${row.version} (${row.versionCode})? Prethodno izdanje će biti povučeno.`,
                              )
                            )
                              publish.mutate(row.id);
                          }}
                        >
                          Objavi
                        </Button>
                      ) : null}
                    </td>
                  </tr>
                ))}
                {!releases.data.length ? (
                  <tr>
                    <td colSpan={7} className="p-8 text-center text-text-muted">
                      Još nema Android izdanja.
                    </td>
                  </tr>
                ) : null}
              </tbody>
            </table>
          </Card>
        ) : null}
      </section>
    </main>
  );
}
