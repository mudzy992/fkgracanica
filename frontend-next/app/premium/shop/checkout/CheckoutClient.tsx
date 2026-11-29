'use client';

import { useState } from 'react';
import { useCart } from '@/lib/cart';
import { usePublicLanguage } from '@/components/public/PublicLanguageProvider';

const PROVIDERS = ['stripe', 'monri', 'paypal'] as const;

export default function CheckoutClient() {
  const { items, total, clear } = useCart();
  const { language } = usePublicLanguage();
  const isEnglish = language === 'en';
  const [provider, setProvider] = useState<(typeof PROVIDERS)[number]>('stripe');
  const [loading, setLoading] = useState(false);
  const [url, setUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleCheckout() {
    setLoading(true);
    setError(null);
    setUrl(null);
    try {
      const res = await fetch('/api/shop/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ productIds: items.map((i) => i.id), provider }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(isEnglish ? 'Checkout is not available right now.' : 'Plaćanje trenutno nije dostupno.');
      setUrl(data.checkoutUrl ?? data.url ?? null);
      clear();
    } catch (e) {
      setError(e instanceof Error ? e.message : isEnglish ? 'Something went wrong.' : 'Došlo je do greške.');
    } finally {
      setLoading(false);
    }
  }

  if (items.length === 0 && !url) {
    return <p className="text-sm text-text-muted">{isEnglish ? 'Your cart is empty. Add products before checkout.' : 'Korpa je prazna — dodaj proizvode prije plaćanja.'}</p>;
  }

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-[var(--border-subtle)] bg-surface p-5">
        <p className="text-xs font-mono text-text-muted">{isEnglish ? 'Total' : 'Ukupno'} {total} KM · {items.length} {isEnglish ? 'items' : 'stavki'}</p>
        <div className="mt-3 flex flex-wrap gap-2">
          {PROVIDERS.map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => setProvider(p)}
              className={`h-11 rounded-xl px-5 text-sm font-semibold capitalize ${provider === p ? 'bg-primary text-white' : 'bg-surface-deep'}`}
            >
              {p}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={handleCheckout}
          disabled={loading || items.length === 0}
          className="mt-4 inline-flex h-11 w-full items-center justify-center rounded-xl bg-primary text-sm font-semibold text-white disabled:opacity-50"
        >
          {loading ? (isEnglish ? 'Processing…' : 'Obrada…') : `${isEnglish ? 'Pay' : 'Plati'} — ${provider}`}
        </button>
        {error ? <p className="mt-2 text-sm text-red-500">{error}</p> : null}
        {url ? (
          <a href={url} target="_blank" rel="noopener noreferrer" className="mt-3 inline-flex text-sm text-primary-light underline">
            {isEnglish ? 'Open checkout:' : 'Otvori plaćanje:'} {url}
          </a>
        ) : null}
      </div>
      <p className="text-xs text-text-muted">{isEnglish ? `Demo checkout — no real payment is processed. Provider: ${provider}.` : `Testno plaćanje — naplata se ne izvršava. Provider: ${provider}.`}</p>
    </div>
  );
}
