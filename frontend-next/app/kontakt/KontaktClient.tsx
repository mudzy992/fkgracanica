'use client';
import { useEffect, useId, useState } from 'react';
import { CheckCircle2, Mail, MapPin, Phone } from 'lucide-react';
import { useAuth } from '@/lib/auth';

type Form = { name: string; email: string; subject: string; message: string };
type Errors = Partial<Record<'name' | 'email' | 'message', string>>;
const inputClass = 'flex h-10 w-full rounded-lg border border-[var(--border-subtle)] bg-background px-3 py-2 text-[16px] text-text placeholder:text-text-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:cursor-not-allowed disabled:opacity-50 md:text-sm';
const labelClass = 'mb-1.5 block text-xs font-semibold uppercase tracking-wider text-text-muted';
function Title({ children }: { children: React.ReactNode }) { return <div className="mb-5 flex items-center gap-3"><div className="h-px flex-1 bg-gradient-to-r from-primary-light/30 to-transparent"/><h2 className="font-display shrink-0 text-sm font-bold uppercase tracking-[0.2em] text-primary-light">{children}</h2><div className="h-px flex-1 bg-gradient-to-l from-primary-light/30 to-transparent"/></div>; }
export default function KontaktClient() {
  const id = useId();
  const { user } = useAuth();
  const [settings, setSettings] = useState<Record<string, string>>({});
  const [form, setForm] = useState<Form>({ name: '', email: '', subject: '', message: '' });
  const [errors, setErrors] = useState<Errors>({});
  const [sent, setSent] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => { if (user) setForm(previous => ({ ...previous, name: [user.firstName, user.lastName].filter(Boolean).join(' ').trim() || previous.name, email: user.email || previous.email })); }, [user]);
  useEffect(() => { const controller = new AbortController(); fetch('/api/backend/settings/public', { signal: controller.signal }).then(r => { if (!r.ok) throw new Error(`settings/public status=${r.status}`); return r.json() as Promise<Record<string, string>>; }).then(setSettings).catch(e => { if (!controller.signal.aborted) console.error('[contact] public settings unavailable', e); }); return () => controller.abort(); }, []);
  const entries = [settings['contact.email'] && { icon: Mail, label: 'Email', value: settings['contact.email'], href: `mailto:${settings['contact.email']}` }, settings['contact.phone'] && { icon: Phone, label: 'Telefon', value: settings['contact.phone'], href: `tel:${settings['contact.phone'].replace(/\s/g, '')}` }, settings['contact.address'] && { icon: MapPin, label: 'Adresa', value: settings['contact.address'], href: undefined }].filter((x): x is { icon: typeof Mail; label: string; value: string; href: string | undefined } => !!x);
  async function submit(event: React.FormEvent) {
    event.preventDefault();
    const next: Errors = {};
    if (form.name.length < 2) next.name = 'Unesite ime (min. 2 znaka)';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) next.email = 'Unesite ispravan email';
    if (form.message.length < 10) next.message = 'Poruka mora imati najmanje 10 znakova';
    setErrors(next); if (Object.keys(next).length) return;
    setPending(true); setError(null);
    try { const response = await fetch('/api/backend/contact', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(form) }); if (!response.ok) throw new Error('Slanje nije uspjelo.'); setSent(true); }
    catch (e) { setError(e instanceof Error ? e.message : 'Došlo je do greške.'); }
    finally { setPending(false); }
  }
  return <div className="contact-content grid gap-10 lg:grid-cols-2 lg:gap-14"><div><Title>Informacije</Title>{entries.length === 0 ? <p className="mt-2 text-sm text-text-muted">Kontakt podaci nisu objavljeni. Pošaljite poruku putem forme.</p> : <ul className="mt-2 space-y-3">{entries.map(entry => { const inner = <><span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary"><entry.icon size={18}/></span><span className="min-w-0"><span className="block text-[10px] font-semibold uppercase tracking-[0.2em] text-text-muted">{entry.label}</span><span className="mt-0.5 block truncate text-sm font-medium text-text">{entry.value}</span></span></>; const cls = 'border-gradient-club glass-premium flex items-center gap-4 rounded-2xl px-4 py-4 transition hover:border-primary/30'; return <li key={entry.label}>{entry.href ? <a href={entry.href} className={cls}>{inner}</a> : <div className={cls}>{inner}</div>}</li>; })}</ul>}<p className="mt-6 text-sm leading-relaxed text-text-muted">Imate pitanje, prijedlog ili želite suradnju? Popunite formu — javit ćemo se čim prije.</p></div>
    <div><Title>Pišite nam</Title><div className="border-gradient-club glass-premium mt-2 rounded-2xl p-6 sm:p-8">{sent ? <div className="flex flex-col items-center gap-3 py-8 text-center"><CheckCircle2 className="text-success" size={40}/><p className="font-display text-lg font-semibold text-text">Poruka je uspješno poslana</p><p className="text-sm text-text-muted">Hvala — odgovorit ćemo u najkraćem roku.</p></div> : <form onSubmit={submit} noValidate className="space-y-4">{(['name', 'email', 'subject', 'message'] as const).map(field => { const labels = { name: 'Ime', email: 'Email', subject: 'Naslov', message: 'Poruka' }; const placeholders = { name: 'Vaše ime', email: 'vas@email.com', subject: 'Naslov poruke', message: 'Vaša poruka…' }; const props = { id: `${id}-${field}`, placeholder: placeholders[field], value: form[field], onChange: (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setForm({ ...form, [field]: event.target.value }) }; const validation = field === 'subject' ? undefined : errors[field]; return <div key={field}><label htmlFor={props.id} className={labelClass}>{labels[field]} {field === 'subject' && <span className="font-normal normal-case tracking-normal">(opcionalno)</span>}</label>{field === 'message' ? <textarea {...props} className="flex min-h-36 w-full rounded-lg border border-[var(--border-subtle)] bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring-focus)]"/> : <input {...props} type={field === 'email' ? 'email' : 'text'} className={inputClass}/ >}{validation && <p className="mt-1 text-xs text-danger">{validation}</p>}</div>; })}{error && <p role="alert" className="text-sm text-danger">{error}</p>}<button type="submit" disabled={pending} className="inline-flex h-9 items-center justify-center gap-2 rounded-lg bg-primary px-4 text-[15px] font-bold leading-none tracking-[-0.01em] text-white transition-colors hover:bg-primary-light hover:text-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent disabled:pointer-events-none disabled:opacity-50 sm:h-10 sm:w-auto sm:px-5 w-full">{pending ? 'Šaljem…' : 'Pošalji poruku'}</button></form>}</div></div>
  </div>;
}
