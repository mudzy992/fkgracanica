'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { getApiUrl } from '@/lib/media';
import { parseMonriForm, type MonriFormPayload } from '@/lib/monri';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { PublicText } from '@/components/public/PublicText';

type BridgeState = 'loading' | 'ready' | 'unauthenticated' | 'error';

export function MonriBridgeClient({ sessionId }: { sessionId: string }) {
  const [state, setState] = useState<BridgeState>('loading');
  const [form, setForm] = useState<MonriFormPayload | null>(null);
  const [submitted, setSubmitted] = useState(false);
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
          credentials: 'same-origin',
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
    if (state !== 'ready' || !form || submitted) return;
    const timer = window.setTimeout(() => {
      setSubmitted(true);
      formRef.current?.requestSubmit();
    }, 250);
    return () => window.clearTimeout(timer);
  }, [form, state, submitted]);

  if (state === 'unauthenticated') {
    return (
      <Card className="mx-auto w-full max-w-lg p-6 text-center sm:p-8">
        <h1 className="font-display text-xl font-bold"><PublicText bs="Prijava je potrebna" en="Sign-in required" /></h1>
        <p className="mt-2 text-sm text-text-muted"><PublicText bs="Prijavite se kako bismo sigurno nastavili već započeto plaćanje." en="Sign in to securely continue your payment." /></p>
        <Link href={`/prijava?next=${encodeURIComponent(returnPath)}`} className="mt-5 inline-flex min-h-11 items-center rounded-xl bg-primary px-4 font-semibold text-white hover:bg-primary-light focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"><PublicText bs="Prijava" en="Sign in" /></Link>
      </Card>
    );
  }

  if (state === 'error') {
    return (
      <Card className="mx-auto w-full max-w-lg p-6 text-center sm:p-8" role="alert">
        <h1 className="font-display text-xl font-bold"><PublicText bs="Plaćanje nije moguće pokrenuti" en="Unable to start payment" /></h1>
        <p className="mt-2 text-sm text-text-muted"><PublicText bs="Sesija možda nedostaje ili je istekla. Vratite se i pokušajte ponovo." en="The session may be missing or expired. Go back and try again." /></p>
        <Link href={backPath} className="mt-5 inline-flex min-h-11 items-center rounded-xl border border-[var(--border-subtle)] px-4 font-semibold hover:bg-surface-deep focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"><PublicText bs="Povratak" en="Go back" /></Link>
      </Card>
    );
  }

  return (
    <Card className="mx-auto w-full max-w-lg p-6 text-center sm:p-8">
      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary-light"><PublicText bs="Sigurno plaćanje" en="Secure payment" /></p>
      <h1 className="mt-2 font-display text-xl font-bold"><PublicText bs="Preusmjeravamo na Monri" en="Redirecting to Monri" /></h1>
      <p className="mt-2 text-sm text-text-muted"><PublicText bs="Ne zatvarajte ovu stranicu. Ako se preusmjeravanje ne pokrene, nastavite ručno." en="Do not close this page. If the redirect does not start, continue manually." /></p>
      {state === 'loading' ? <Skeleton className="mx-auto mt-6 h-2 w-full" /> : null}
      {form ? (
        <form
          ref={formRef}
          action={form.action}
          method="post"
          className="mt-6"
          onSubmit={() => setSubmitted(true)}
        >
          {Object.entries(form.fields).map(([name, value]) => <input key={name} type="hidden" name={name} value={value} />)}
          <button
            type="submit"
            disabled={submitted}
            className="min-h-11 rounded-xl bg-primary px-5 font-semibold text-white hover:bg-primary-light focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:opacity-60"
          >
            <PublicText bs="Nastaviti ručno" en="Continue manually" />
          </button>
        </form>
      ) : null}
      {state === 'loading' ? <div aria-busy="true" className="mt-6"><Skeleton className="h-11 w-full" /></div> : null}
    </Card>
  );
}
