'use client';
import { useRef, useState } from 'react';
import { Camera, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { mediaUrl } from '@/lib/media-url';
import { usePublicLanguage } from '@/components/public/PublicLanguageProvider';

export type AccountUser = { id: string; email: string; firstName?: string | null; lastName?: string | null; avatarPath?: string | null; notifyLiveMatch?: boolean | null };
export function AccountProfile({ user, onChange, onExpired }: { user: AccountUser; onChange: (user: AccountUser) => void; onExpired: () => void }) {
  const { language } = usePublicLanguage();
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function request(path: string, init: RequestInit): Promise<unknown> {
    const response = await fetch(`/api/backend${path}`, { ...init, credentials: 'same-origin', cache: 'no-store' });
    if (response.status === 401 || response.status === 403) { onExpired(); throw new Error('session-expired'); }
    if (!response.ok) throw new Error('request-failed');
    return response.json();
  }
  async function updateAvatar(file?: File) {
    setBusy(true); setError('');
    try {
      let value: unknown;
      if (file) {
        const form = new FormData(); form.append('file', file);
        const upload = await request('/upload', { method: 'POST', body: form }) as { path?: string };
        if (!upload.path) throw new Error('upload-failed');
        value = await request('/auth/profile', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ avatarPath: upload.path }) });
      } else value = await request('/auth/profile/avatar', { method: 'DELETE' });
      if (value && typeof value === 'object') onChange({ ...user, ...value });
    } catch (err) {
      if (!(err instanceof Error && err.message === 'session-expired')) setError(file ? (language === 'en' ? 'Profile photo was not saved.' : 'Profilna slika nije sačuvana.') : (language === 'en' ? 'Profile photo was not removed.' : 'Profilna slika nije uklonjena.'));
    } finally { setBusy(false); }
  }
  async function toggle() {
    setBusy(true); setError('');
    try { const value = await request('/auth/preferences', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ notifyLiveMatch: user.notifyLiveMatch === false }) }); if (value && typeof value === 'object') onChange({ ...user, ...value }); }
    catch (err) { if (!(err instanceof Error && err.message === 'session-expired')) setError(language === 'en' ? 'Unable to save preferences.' : 'Postavke nije moguće sačuvati.'); }
    finally { setBusy(false); }
  }
  const avatar = mediaUrl(user.avatarPath, 'medium');
  const initials = `${user.firstName?.[0] ?? ''}${user.lastName?.[0] ?? ''}`.toUpperCase() || user.email[0]?.toUpperCase() || '?';
  const enabled = user.notifyLiveMatch !== false;
  return <>
    <div className="mt-6 flex flex-wrap items-center gap-4 rounded-xl border border-[var(--border-subtle)] p-4"><div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-full bg-primary/15">{avatar ? <img src={avatar} alt="" className="h-full w-full object-cover" /> : <span className="flex h-full w-full items-center justify-center text-lg font-semibold text-primary">{initials}</span>}</div><div className="min-w-0 flex-1"><p className="text-sm font-semibold">Profilna slika</p><p className="text-xs text-text-muted">JPG ili PNG.</p></div><div className="flex shrink-0 gap-2"><Button type="button" variant="outline" size="sm" disabled={busy} onClick={() => input.current?.click()}><Camera className="mr-1 h-4 w-4" />{user.avatarPath ? 'Promijeni' : 'Dodaj'}</Button>{user.avatarPath && <Button type="button" variant="outline" size="sm" disabled={busy} onClick={() => void updateAvatar()}><Trash2 className="mr-1 h-4 w-4" />{language === 'en' ? 'Delete' : 'Obriši'}</Button>}</div><input ref={input} type="file" accept="image/*" className="hidden" onChange={(e) => { const file = e.target.files?.[0]; e.target.value = ''; if (file) void updateAvatar(file); }} /></div>
    <div className="mt-6 flex items-center justify-between gap-3 rounded-xl border border-[var(--border-subtle)] p-4"><div><p id="live-push-label" className="text-sm font-semibold">{language === 'en' ? 'Live match push' : 'Live push obavijesti'}</p><p className="text-xs text-text-muted">{language === 'en' ? 'Goals, cards and other live actions. Turn off to mute push.' : 'Golovi, kartoni i ostale akcije uživo. Isključite da utišate push.'}</p></div><button id="live-push" type="button" role="switch" aria-labelledby="live-push-label" aria-checked={enabled} disabled={busy} onClick={() => void toggle()} className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent disabled:cursor-not-allowed disabled:opacity-50 ${enabled ? 'bg-primary' : 'bg-[var(--border-subtle)]'}`}><span className={`pointer-events-none block h-5 w-5 rounded-full bg-white shadow transition-transform ${enabled ? 'translate-x-5' : 'translate-x-0'}`} /></button></div>
    {error && <p role="alert" className="w-full text-sm text-danger">{error}</p>}
  </>;
}
