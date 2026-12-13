'use client';

import { useEffect, useState } from 'react';
import { PublicText } from '@/components/public/PublicText';

export function UnsubscribeStatus() {
  const [state, setState] = useState<'loading' | 'ok' | 'err'>('loading');
  useEffect(() => {
    const token = new URLSearchParams(window.location.search).get('token') ?? '';
    if (!token || token.length > 2048) { setState('err'); return; }
    let active = true;
    void fetch(`/api/backend/newsletter/unsubscribe?token=${encodeURIComponent(token)}`, { cache: 'no-store', referrerPolicy: 'no-referrer' })
      .then(response => { if (active) setState(response.ok ? 'ok' : 'err'); })
      .catch(() => { if (active) setState('err'); });
    return () => { active = false; };
  }, []);
  if (state === 'loading') return <p role="status" className="text-sm text-text-muted"><PublicText bs="Obrađujemo zahtjev…" en="Processing your request…" /></p>;
  if (state === 'ok') return <p role="status" className="text-sm"><PublicText bs="Odjavljeni ste. Više nećete primati newsletter." en="You are unsubscribed. You will no longer receive the newsletter." /></p>;
  return <p role="status" className="text-sm text-danger"><PublicText bs="Link nije validan ili je već iskorišten." en="The link is invalid or has already been used." /></p>;
}
