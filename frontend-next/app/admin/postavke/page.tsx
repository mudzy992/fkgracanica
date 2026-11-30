'use client';

import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Button } from '../../../components/ui/button';
import { Card } from '../../../components/ui/card';
import { getAuthHeader } from '../../../lib/api';
import { useAuth } from '../../../lib/auth';
import { getApiUrl, mediaUrl } from '../../../lib/media';
import { hasPermission } from '../../../lib/permissions';
import {
  SETTINGS_GROUPS,
  SETTINGS_MODULES,
  SETTING_DESCRIPTIONS,
  SETTING_LABELS,
  isInvalidChangedYouTubeUrl,
  settingInputType,
  settingsFieldKeys,
  settingsModuleBlockReason,
  type SettingsGroup,
} from '../../../lib/settings-model';

type Values = Record<string, string>;
type Scope = 'public' | 'private';
const PUBLIC_KEY = ['settings', 'public'] as const;
const PRIVATE_KEY = ['settings', 'private'] as const;
const FLAGS_KEY = ['settings', 'module-flags'] as const;

async function getSettings(path: string): Promise<Values> {
  const response = await fetch(`${getApiUrl()}/settings/${path}`, { headers: getAuthHeader(), cache: 'no-store' });
  if (!response.ok) throw new Error(await response.text().catch(() => `Greška ${response.status}`));
  return response.json() as Promise<Values>;
}

async function putSettings(scope: Scope, draft: Values): Promise<Values> {
  const response = await fetch(`${getApiUrl()}/settings/${scope}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', ...getAuthHeader() },
    body: JSON.stringify(draft),
  });
  if (!response.ok) throw new Error(await response.text().catch(() => `Greška ${response.status}`));
  return response.json() as Promise<Values>;
}

type MediaAsset = { id: string; filename: string; originalPath: string; thumbPath?: string | null; mimeType?: string };
function CrestMediaPicker({ value, disabled, onChange }: { value: string; disabled: boolean; onChange: (path: string) => void }) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const assetsQuery = useQuery({
    queryKey: ['settings', 'media-assets', search],
    enabled: open,
    queryFn: async (): Promise<MediaAsset[]> => {
      const params = new URLSearchParams({ page: '1', limit: '60' });
      if (search.trim()) params.set('search', search.trim());
      const response = await fetch(`${getApiUrl()}/media/assets?${params}`, { headers: getAuthHeader(), cache: 'no-store' });
      if (!response.ok) throw new Error('Medijska biblioteka zahtijeva media.read.');
      const data = await response.json();
      return Array.isArray(data) ? data : data.data ?? data.items ?? data.assets ?? [];
    },
  });
  return <div className="space-y-2">
    <input type="text" aria-label="Putanja grba" value={value} disabled={disabled} onChange={(event) => onChange(event.target.value)} placeholder="Putanja ili URL grba" className="min-h-10 w-full rounded-xl border border-[var(--border-subtle)] bg-surface-deep px-3 py-2 text-sm text-text outline-none focus:border-primary disabled:opacity-60" />
    {!disabled ? <div className="flex flex-wrap gap-2"><Button type="button" variant="outline" size="sm" onClick={() => setOpen(true)}>{value ? 'Promijeni iz medija' : 'Odaberi iz medija'}</Button>{value ? <Button type="button" variant="ghost" size="sm" onClick={() => onChange('')}>Ukloni</Button> : null}</div> : null}
    {open ? <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-3">
      <section role="dialog" aria-modal="true" aria-labelledby="crest-picker-title" className="flex max-h-[90dvh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-background shadow-2xl">
        <header className="flex items-center justify-between border-b border-[var(--border-subtle)] px-5 py-4"><h2 id="crest-picker-title" className="font-semibold">Odaberi grb iz medijske biblioteke</h2><button type="button" aria-label="Zatvori" onClick={() => setOpen(false)} className="rounded-lg px-3 py-1 text-sm hover:bg-surface-deep">Zatvori</button></header>
        <div className="space-y-3 overflow-y-auto p-4"><input type="search" aria-label="Pretraži medije" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Pretraži slike…" className="min-h-10 w-full rounded-xl border border-[var(--border-subtle)] bg-surface-deep px-3 text-sm" />
          {assetsQuery.isLoading ? <p className="py-8 text-center text-sm text-text-muted">Učitavanje medija…</p> : assetsQuery.isError ? <p role="alert" className="py-8 text-center text-sm text-danger">{assetsQuery.error.message}</p> : <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 md:grid-cols-6">{(assetsQuery.data ?? []).map((asset) => <button type="button" key={asset.id} onClick={() => { onChange(asset.originalPath); setOpen(false); }} className="overflow-hidden rounded-xl border border-[var(--border-subtle)] text-left hover:border-primary"><img src={mediaUrl(asset.thumbPath ?? asset.originalPath, 'thumb')} alt={asset.filename} className="aspect-square w-full object-cover"/><span className="block truncate p-2 text-xs">{asset.filename}</span></button>)}</div>}
          {!assetsQuery.isLoading && !assetsQuery.isError && !assetsQuery.data?.length ? <p className="py-8 text-center text-sm text-text-muted">Nema dostupnih slika.</p> : null}
        </div>
      </section>
    </div> : null}
  </div>;
}

function SettingControl({ settingKey, value, disabled, onChange }: { settingKey: string; value: string; disabled: boolean; onChange: (value: string) => void }) {
  const kind = settingInputType(settingKey);
  if (settingKey === 'club.crestUrl') return <CrestMediaPicker value={value} disabled={disabled} onChange={onChange} />;
  if (kind === 'boolean') {
    return (
      <button type="button" role="switch" aria-checked={value === 'true'} aria-label={SETTING_LABELS[settingKey] ?? settingKey}
        disabled={disabled} onClick={() => onChange(String(value !== 'true'))}
        className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${value === 'true' ? 'bg-primary' : 'bg-surface-deep'}`}>
        <span className={`h-5 w-5 rounded-full bg-white shadow transition-transform ${value === 'true' ? 'translate-x-6' : 'translate-x-1'}`} />
      </button>
    );
  }
  return (
    <input type={kind} aria-label={SETTING_LABELS[settingKey] ?? settingKey}
      placeholder={settingKey === 'live.prematchAudioUrl' ? 'https://www.youtube.com/watch?v=...' : undefined}
      value={value} disabled={disabled} onChange={(event) => onChange(event.target.value)}
      className="min-h-10 w-full rounded-xl border border-[var(--border-subtle)] bg-surface-deep px-3 py-2 text-sm text-text outline-none focus:border-primary disabled:cursor-not-allowed disabled:opacity-60 sm:max-w-sm" />
  );
}

function FieldRows({ group, values, draft, readOnly, setValue }: { group: SettingsGroup; values: Values; draft: Values; readOnly: boolean; setValue: (key: string, value: string) => void }) {
  const keys = settingsFieldKeys(values, group);
  if (!keys.length) return <p className="p-6 text-sm text-text-muted">Nema postavki u ovoj grupi.</p>;
  return <div className="divide-y divide-[var(--border-subtle)]">
    {group.description ? <p className="px-5 pb-1 pt-4 text-xs text-text-muted">{group.description}</p> : null}
    {keys.map((key) => {
      const value = draft[key] ?? values[key] ?? '';
      const isCrest = key === 'club.crestUrl';
      return <div key={key} className={`flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between ${isCrest ? 'sm:items-start' : ''}`}>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-medium">{SETTING_LABELS[key] ?? key}</p>
          {SETTING_DESCRIPTIONS[key] ? <p className="mt-1 text-xs leading-relaxed text-text-muted">{SETTING_DESCRIPTIONS[key]}</p> : null}
          {isCrest && value ? <img src={mediaUrl(value, 'thumb')} alt="Pregled grba" className="mt-3 h-16 w-16 rounded-lg object-contain" /> : null}
        </div>
        <div className="w-full shrink-0 sm:max-w-sm">
          <SettingControl settingKey={key} value={value} disabled={readOnly} onChange={(next) => setValue(key, next)} />
        </div>
      </div>;
    })}
  </div>;
}

export default function SettingsAdminPage() {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const canUpdate = hasPermission(user?.permissions, 'settings.update');
  const [scope, setScope] = useState<Scope>('public');
  const [activeTab, setActiveTab] = useState('modules');
  const [draft, setDraft] = useState<Values>({});
  const [validationError, setValidationError] = useState('');
  const [saveSuccess, setSaveSuccess] = useState(false);
  const publicQuery = useQuery({ queryKey: PUBLIC_KEY, queryFn: () => getSettings('public') });
  const privateQuery = useQuery({ queryKey: PRIVATE_KEY, queryFn: () => getSettings('private') });
  const flagsQuery = useQuery({ queryKey: FLAGS_KEY, queryFn: () => getSettings('module-flags') });
  const mutation = useMutation({
    mutationFn: () => putSettings(scope, draft),
    onSuccess: async (result) => {
      await queryClient.setQueryData(scope === 'public' ? PUBLIC_KEY : PRIVATE_KEY, result);
      await Promise.all([queryClient.invalidateQueries({ queryKey: FLAGS_KEY }), queryClient.invalidateQueries({ queryKey: scope === 'public' ? PUBLIC_KEY : PRIVATE_KEY })]);
      setDraft({});
      setValidationError('');
      setSaveSuccess(true);
    },
  });

  const publicValues = publicQuery.data ?? {};
  const privateValues = privateQuery.data ?? {};
  const moduleValues = { ...flagsQuery.data, ...publicValues, ...privateValues, ...draft };
  const values = scope === 'public' ? publicValues : privateValues;
  const loading = scope === 'public' ? publicQuery.isLoading : privateQuery.isLoading;
  const error = scope === 'public' ? publicQuery.error : privateQuery.error;
  const groups = useMemo(() => SETTINGS_GROUPS.filter((group) => group.scope === scope && settingsFieldKeys(values, group).length > 0 && !(group.id === 'live' && moduleValues['feature.live'] === 'false')), [moduleValues, scope, values]);
  const selectedGroup = groups.find((group) => group.id === activeTab);
  const modules = SETTINGS_MODULES.filter((module) => module.scope === scope);

  const switchScope = (next: Scope) => { setScope(next); setActiveTab('modules'); setDraft({}); setValidationError(''); setSaveSuccess(false); mutation.reset(); };
  const updateDraft = (key: string, value: string) => { if (!canUpdate) return; setDraft((current) => ({ ...current, [key]: value })); setValidationError(''); setSaveSuccess(false); };
  const save = () => {
    if (!canUpdate || !Object.keys(draft).length) return;
    if (scope === 'private' && !window.confirm('Spremiti privatne postavke?')) return;
    if (scope === 'public' && isInvalidChangedYouTubeUrl(draft['live.prematchAudioUrl'], publicValues['live.prematchAudioUrl'])) {
      setValidationError('Unesite ispravan YouTube link ili ostavite polje prazno.');
      setActiveTab('live');
      return;
    }
    mutation.mutate();
  };

  return <div className="mx-auto max-w-5xl space-y-6">
    <header className="flex flex-wrap items-start justify-between gap-4">
      <div><h1 className="font-display text-2xl font-bold">Postavke</h1><p className="mt-1 text-sm text-text-muted">Konfiguracija javnog portala, SMTP servisa i privatnih sistemskih postavki.</p></div>
      <div className="flex gap-2" aria-label="Opseg postavki">
        {(['public', 'private'] as const).map((value) => <Button key={value} size="sm" variant={scope === value ? 'default' : 'outline'} onClick={() => switchScope(value)}>{value === 'public' ? 'Javne' : 'Privatne'}</Button>)}
      </div>
    </header>

    <Card className="overflow-hidden">
      <div role="tablist" aria-label="Grupe postavki" className="flex gap-1 overflow-x-auto border-b border-[var(--border-subtle)] bg-surface/40 p-2">
        <button role="tab" aria-selected={activeTab === 'modules'} onClick={() => setActiveTab('modules')} className={`shrink-0 rounded-lg px-3 py-2 text-sm ${activeTab === 'modules' ? 'bg-primary text-white' : 'text-text-muted hover:bg-surface-deep'}`}>Moduli</button>
        {groups.map((group) => <button key={group.id} role="tab" aria-selected={activeTab === group.id} onClick={() => setActiveTab(group.id)} className={`shrink-0 rounded-lg px-3 py-2 text-sm ${activeTab === group.id ? 'bg-primary text-white' : 'text-text-muted hover:bg-surface-deep'}`}>{group.title}</button>)}
      </div>

      {scope === 'public' && activeTab === 'modules' ? <p className="border-b border-[var(--border-subtle)] px-5 py-3 text-xs leading-relaxed text-text-muted">Uključite ili isključite funkcionalnosti aplikacije. Modul koji ovisi o drugom ne može biti uključen bez roditelja, niti roditelj isključen dok je ovisni modul aktivan.</p> : null}
      {loading ? <div className="space-y-3 p-6" aria-busy="true"><div className="h-5 w-40 animate-pulse rounded bg-surface-deep"/><div className="h-20 animate-pulse rounded-xl bg-surface-deep"/><div className="h-20 animate-pulse rounded-xl bg-surface-deep"/></div> : error ? <div className="p-8 text-center"><p role="alert" className="text-sm text-danger">Greška pri učitavanju postavki. Privatne postavke zahtijevaju settings.read.</p><Button className="mt-3" variant="outline" size="sm" onClick={() => void (scope === 'public' ? publicQuery.refetch() : privateQuery.refetch())}>Pokušaj ponovo</Button></div> : activeTab === 'modules' ? <ul className="divide-y divide-[var(--border-subtle)]">
        {modules.map((module) => {
          const current = draft[module.key] ?? moduleValues[module.key] ?? (module.key === 'feature.showcaseMode' ? 'false' : 'true');
          const enabled = current !== 'false';
          const blockOff = settingsModuleBlockReason(module.key, false, moduleValues);
          const blockOn = settingsModuleBlockReason(module.key, true, moduleValues);
          const disabled = !canUpdate || (enabled ? !!blockOff : !!blockOn);
          return <li key={module.key} className="flex flex-col gap-3 px-5 py-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0 flex-1"><p className="text-sm font-medium">{module.label}</p><p className="mt-1 text-xs leading-relaxed text-text-muted">{module.description}</p>{(enabled ? blockOff : blockOn) ? <p className="mt-2 text-xs text-amber-700">{enabled ? blockOff : blockOn}</p> : null}</div>
            <button type="button" role="switch" aria-checked={enabled} aria-label={module.label} disabled={disabled} onClick={() => updateDraft(module.key, String(!enabled))} className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${enabled ? 'bg-primary' : 'bg-surface-deep'}`}><span className={`h-5 w-5 rounded-full bg-white shadow transition-transform ${enabled ? 'translate-x-6' : 'translate-x-1'}`} /></button>
          </li>;
        })}
        {!modules.length ? <li className="p-6 text-sm text-text-muted">Nema modula u ovom opsegu.</li> : null}
      </ul> : selectedGroup ? <FieldRows group={selectedGroup} values={values} draft={draft} readOnly={!canUpdate} setValue={updateDraft} /> : <p className="p-6 text-sm text-text-muted">Odaberite grupu postavki.</p>}

      {(validationError || mutation.error || saveSuccess || (canUpdate && Object.keys(draft).length > 0)) ? <div className="sticky bottom-0 flex flex-col gap-3 border-t border-[var(--border-subtle)] bg-background/95 px-5 py-4 backdrop-blur sm:flex-row sm:items-center sm:justify-between">
        <div aria-live="polite">{validationError ? <p role="alert" className="text-sm text-danger">{validationError}</p> : null}{mutation.error ? <p role="alert" className="text-sm text-danger">Spremanje nije uspjelo: {mutation.error.message || 'provjerite dozvole i pokušajte ponovo.'}</p> : null}{saveSuccess ? <p role="status" className="text-sm text-green-700">Postavke su uspješno sačuvane.</p> : null}</div>
        {canUpdate && Object.keys(draft).length > 0 ? <div className="flex justify-end gap-2"><Button variant="outline" size="sm" onClick={() => { setDraft({}); setValidationError(''); setSaveSuccess(false); mutation.reset(); }}>Odbaci</Button><Button size="sm" onClick={save} disabled={mutation.isPending}>{mutation.isPending ? 'Spremanje…' : 'Sačuvaj promjene'}</Button></div> : null}
      </div> : null}
    </Card>
      {!canUpdate ? <p className="text-xs text-text-muted">Pregled je u načinu samo za čitanje (vaša uloga nema pravo izmjene postavki).</p> : null}
  </div>;
}
