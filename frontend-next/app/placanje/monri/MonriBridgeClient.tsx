'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { getApiUrl } from '@/lib/media';
import { parseMonriForm, type MonriFormPayload } from '@/lib/monri';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';

type BridgeState = 'loading' | 'ready' | 'unauthenticated' | 'error';

export function MonriBridgeClient({ sessionId }: { sessionId: string }) {
  const [state, setState] = useState<BridgeState>('loading');
  const [form, setForm] = useState<MonriFormPayload | null>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const returnPath = `/placanje/monri?sid=${encodeURIComponent(sessionId)}`;
  const backPath = sessionId.startsWith('m-') ? '/clanstvo' : '/ulaznice';

  useEffect(() => {
    const controller = new AbortController();
    if (!sessionId || sessionId.length > 200) {
      setState('error');
      return () => controller.abort();
    }

    async function loadForm() {
      try {
        const query = new URLSearchParams({ sessionId, origin: window.location.origin });
        const response = await fetch(`${getApiUrl()}/payments/monri/form?${query}`, {
          cache: 'no-store',
          signal: controller.signal,
        });
        if (response.status === 401 || response.status === 403) {
          setState('unauthenticated');
          return;
        }
        if (!response.ok) throw new Error('Monri payment form is not available');
        const payload = parseMonriForm(await response.json());
        if (!payload) throw new Error('Invalid Monri payment form');
        setForm(payload);
        setState('ready');
      } catch {
        if (!controller.signal.aborted) setState('error');
      }
    }

    void loadForm();
    return () => controller.abort();
  }, [sessionId]);

  useEffect(() => {
    if (state !== 'ready' || !form) return;
    const timer = window.setTimeout(() => formRef.current?.requestSubmit(), 250);
    return () => window.clearTimeout(timer);
  }, [form, state]);

  if (state === 'unauthenticated') {
    return (
      <Card className="mx-auto w-full max-w-lg p-6 text-center sm:p-8">
        <h1 className="font-display text-xl font-bold">Prijava je potrebna</h1>
        <p className="mt-2 text-sm text-text-muted">Prijavite se kako bismo sigurno nastavili već započeto plaćanje.</p>
        <Link href={`/prijava?next=${encodeURIComponent(returnPath)}`} className="mt-5 inline-flex min-h-11 items-center rounded-xl bg-primary px-4 font-semibold text-white hover:bg-primary-light focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary">Prijava</Link>
      </Card>
    );
  }

  if (state === 'error') {
    return (
      <Card className="mx-auto w-full max-w-lg p-6 text-center sm:p-8" role="alert">
        <h1 className="font-display text-xl font-bold">Plaćanje nije moguće pokrenuti</h1>
        <p className="mt-2 text-sm text-text-muted">Sesija možda nedostaje ili je istekla. Vratite se i pokušajte ponovo.</p>
        <Link href={backPath} className="mt-5 inline-flex min-h-11 items-center rounded-xl border border-[var(--border-subtle)] px-4 font-semibold hover:bg-surface-deep focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary">Povratak</Link>
      </Card>
    );
  }

  return (
    <Card className="mx-auto w-full max-w-lg p-6 text-center sm:p-8">
      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary-light">Sigurno plaćanje</p>
      <h1 className="mt-2 font-display text-xl font-bold">Preusmjeravamo na Monri</h1>
      <p className="mt-2 text-sm text-text-muted">Ne zatvarajte ovu stranicu. Ako se preusmjeravanje ne pokrene, nastavite ručno.</p>
      {state === 'loading' ? <Skeleton className="mx-auto mt-6 h-2 w-full" /> : null}
      {form ? (
        <form ref={formRef} action={form.action} method="post" className="mt-6">
          {Object.entries(form.fields).map(([name, value]) => <input key={name} type="hidden" name={name} value={value} />)}
          <button type="submit" className="min-h-11 rounded-xl bg-primary px-5 font-semibold text-white hover:bg-primary-light focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary">Nastaviti ručno</button>
        </form>
      ) : null}
      {state === 'loading' ? <div aria-busy="true" className="mt-6"><Skeleton className="h-11 w-full" /></div> : null}
    </Card>
  );
}
