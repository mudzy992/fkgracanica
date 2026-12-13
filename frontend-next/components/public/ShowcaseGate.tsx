'use client';

import { useSearchParams } from 'next/navigation';
import { createContext, useEffect, useState, type ReactNode } from 'react';
import { ShowcaseClient } from '@/app/platforma/ShowcaseClient';
import { showcaseGateState } from '@/lib/showcase-gate';
import type { ShowcasePayload } from '@/lib/showcase';

export const PublicModuleFlagsContext = createContext<Record<string, string> | null>(null);

export function ShowcaseGate({ children }: { children: ReactNode }) {
  const preview = useSearchParams().get('showcase');
  const [flags, setFlags] = useState<Record<string, string> | null>(null);
  const [loading, setLoading] = useState(true);
  const [flagsError, setFlagsError] = useState(false);
  const [showcase, setShowcase] = useState<ShowcasePayload | null>(null);
  const [showcaseError, setShowcaseError] = useState(false);
  useEffect(() => {
    let active = true;
    fetch('/api/backend/settings/module-flags', { cache: 'no-store' })
      .then(response => { if (!response.ok) throw new Error(`module flags: ${response.status}`); return response.json() as Promise<Record<string, string>>; })
      .then(value => { if (active) setFlags(value); })
      .catch(() => { if (active) setFlagsError(true); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);
  const state = showcaseGateState(loading, flags?.['feature.showcaseMode'], preview);
  useEffect(() => {
    if (state !== 'showcase') return;
    let active = true;
    setShowcaseError(false);
    fetch('/api/backend/public/showcase', { cache: 'no-store' })
      .then(response => { if (!response.ok) throw new Error(`showcase: ${response.status}`); return response.json() as Promise<ShowcasePayload>; })
      .then(data => { if (active) setShowcase(data); })
      .catch(() => { if (active) setShowcaseError(true); });
    return () => { active = false; };
  }, [state]);
  const hiddenContent = <PublicModuleFlagsContext.Provider value={flags}><div hidden={state !== 'content' || flagsError}>{children}</div></PublicModuleFlagsContext.Provider>;
  if (state !== 'showcase') return <>{hiddenContent}{flagsError && <p role="alert" className="px-4 py-24 text-center text-red-300">Stranicu trenutno nije moguće učitati.</p>}</>;
  return <>{hiddenContent}{showcase ? <ShowcaseClient payload={showcase} /> : <div id="top" className="min-h-dvh bg-background text-white"><main>{showcaseError
    ? <p className="px-4 py-24 text-center text-red-300">Prezentacija trenutno nije dostupna.</p>
    : <p className="px-4 py-24 text-center text-blue-200/70">Učitavanje prezentacije…</p>}</main></div>}</>;
}
