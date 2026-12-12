'use client';
import { useId, useState } from 'react';

export function ClubNewsletterForm({ language }: { language: 'bs' | 'en' }) {
  const id = useId();
  const [email, setEmail] = useState('');
  const [state, setState] = useState<'idle' | 'pending' | 'done' | 'error'>('idle');
  const [error, setError] = useState('');
  async function submit(event: React.FormEvent) {
    event.preventDefault(); setState('pending');
    try {
      const response = await fetch('/api/backend/newsletter/subscribe', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email }) });
      if (!response.ok) { const body = await response.json().catch(() => ({})) as { message?: string }; throw new Error(body.message || 'Pretplata nije uspjela.'); }
      setEmail(''); setState('done');
    } catch (e) { setError(e instanceof Error ? e.message : 'Pretplata nije uspjela.'); setState('error'); }
  }
  if (state === 'done') return <p role="status" className="mt-4 text-sm text-success">Hvala na pretplati!</p>;
  return <form onSubmit={submit} className="mt-4 space-y-2"><label htmlFor={id} className="sr-only">Email</label><input id={id} type="email" required value={email} onChange={event => setEmail(event.target.value)} placeholder="Email" className="flex h-10 w-full rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-[16px] text-white placeholder:text-white/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:cursor-not-allowed disabled:opacity-50 md:text-sm"/><button type="submit" disabled={state === 'pending'} className="inline-flex h-9 w-full items-center justify-center gap-2 rounded-lg bg-primary px-4 text-[15px] font-bold leading-none tracking-[-0.01em] text-white transition-colors hover:bg-primary-light hover:text-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:pointer-events-none disabled:opacity-50 sm:h-10 sm:px-5 sm:text-[16px] lg:h-11 lg:px-6 xl:h-10 xl:px-5 xl:text-[15px]">{language === 'en' ? 'Subscribe' : 'Pretplati se'}</button>{state === 'error' && <p role="alert" className="text-xs text-danger">{error}</p>}</form>;
}
