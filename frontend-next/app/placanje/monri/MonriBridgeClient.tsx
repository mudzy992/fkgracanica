'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { getApiUrl } from '@/lib/media';
import { parseMonriForm, type MonriFormPayload } from '@/lib/monri';
import { buildSignInReturnHref } from '@/lib/payment-return';
import { Skeleton } from '@/components/ui/skeleton';
import { PublicText } from '@/components/public/PublicText';

type BridgeState = 'loading' | 'ready' | 'unauthenticated' | 'missing' | 'error';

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
      setState('missing');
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

  if (state === 'unauthenticated' || state === 'error' || state === 'missing') {
    return <div className="mx-auto max-w-md px-4 py-16 text-center text-sm text-text-muted" role="alert">
      <p>{state === 'unauthenticated' ? <PublicText bs="Prijava je potrebna za plaćanje." en="Signing in is required to pay." /> : state === 'missing' ? <PublicText bs="Nedostaje Monri sesija." en="The Monri session is missing." /> : <PublicText bs="Monri forma nije spremna. Provjerite ključeve u adminu." en="The Monri form is not ready. Check the keys in admin." />}</p>
      {state === 'unauthenticated' && <Link href={buildSignInReturnHref(returnPath, backPath)} className="mt-4 inline-block text-primary-light"><PublicText bs="Prijava" en="Sign in" /></Link>}
      <Link href={backPath} className="mt-4 block text-primary-light"><PublicText bs="Nazad" en="Back" /></Link>
    </div>;
  }
  return <>
    <Skeleton className="mx-auto mt-16 h-32 max-w-md" />
    {form && <form ref={formRef} action={form.action} method="post" onSubmit={() => setSubmitted(true)}>{Object.entries(form.fields).map(([name, value]) => <input key={name} type="hidden" name={name} value={value} />)}<button type="submit" disabled={submitted} className="sr-only focus:not-sr-only"><PublicText bs="Nastaviti ručno" en="Continue manually" /></button></form>}
  </>;
}
