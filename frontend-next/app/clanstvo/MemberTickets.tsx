'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { TicketOrderList } from '@/app/ulaznice/TicketOrderList';
import { QrCodeImage } from '@/components/public/QrCodeImage';
import { usePublicLanguage } from '@/components/public/PublicLanguageProvider';
import { buildTicketCheckoutBody, createSubmitGuard, getReadyPaymentProviders, isSafeCheckoutRedirectUrl, type PaymentProviderId } from '@/lib/payment-return';
import type { PublicTicketingConfig } from '@/lib/membership-public';
import type { SeasonPassRow, TicketOrderRow } from '@/lib/ticketing-public';

type PassResponse = { pass?: SeasonPassRow | null } | null;
export function MemberTickets({ config, onExpired }: { config: PublicTicketingConfig | null; onExpired: () => void }) {
  const { language } = usePublicLanguage();
  const [orders, setOrders] = useState<TicketOrderRow[]>([]);
  const [pass, setPass] = useState<SeasonPassRow | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const guard = useRef(createSubmitGuard());
  const load = useCallback(async () => {
    try {
      const [ordersResponse, passResponse] = await Promise.all([
        fetch('/api/backend/ticketing/orders', { credentials: 'same-origin', cache: 'no-store' }),
        fetch('/api/backend/ticketing/season-pass/me', { credentials: 'same-origin', cache: 'no-store' }),
      ]);
      if ([ordersResponse.status, passResponse.status].some((status) => status === 401 || status === 403)) { onExpired(); return; }
      if (!ordersResponse.ok || !passResponse.ok) throw new Error('load-failed');
      const data: unknown = await ordersResponse.json();
      if (!Array.isArray(data)) throw new Error('invalid-orders');
      const passData = await passResponse.json() as PassResponse;
      setOrders(data as TicketOrderRow[]); setPass(passData?.pass ?? null); setError('');
    } catch { setError('Ulaznice trenutno nisu dostupne.'); }
    finally { setLoading(false); }
  }, [onExpired]);
  useEffect(() => { void load(); }, [load]);
  async function action(orderId: string, kind: 'cancel' | 'refund') {
    await guard.current.run(async () => {
      setBusy(true); setError('');
      try {
        const response = await fetch(`/api/backend/ticketing/orders/${encodeURIComponent(orderId)}/${kind}`, { method: 'POST', credentials: 'same-origin' });
        if (response.status === 401 || response.status === 403) { onExpired(); return; }
        if (!response.ok) throw new Error('action-failed');
        await load();
      } catch { setError('Akcija nije uspjela.'); } finally { setBusy(false); }
    });
  }
  async function pay(orderId: string, provider: PaymentProviderId) {
    await guard.current.run(async () => {
      setBusy(true); setError('');
      try {
        const body = buildTicketCheckoutBody({ orderId, provider, origin: window.location.origin });
        const response = await fetch('/api/backend/payments/checkout/tickets', { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
        if (response.status === 401 || response.status === 403) { onExpired(); return; }
        const data = await response.json() as { url?: string };
        if (!response.ok || !isSafeCheckoutRedirectUrl(data.url, window.location.origin)) throw new Error('checkout-failed');
        window.location.href = data.url!;
      } catch { setError('Nije moguće pokrenuti online plaćanje ulaznica.'); } finally { setBusy(false); }
    });
  }
  if (loading) return <div className="h-32 w-full animate-pulse rounded-xl bg-surface" />;
  return <div className="space-y-4"><div className="flex flex-wrap items-center justify-between gap-3"><div><h3 className="font-display text-lg font-semibold text-text">Moje ulaznice</h3><p className="text-sm text-text-muted">Pregled po utakmicama — kliknite za detalje.</p></div><Link href="/ulaznice" className="rounded-lg border border-[var(--border-subtle)] px-4 py-2 text-sm font-medium text-text hover:bg-surface">Kupi ulaznice</Link></div>
    {error && <p role="alert" className="text-sm text-danger">{error}</p>}
    {pass?.status === 'ACTIVE' && pass.qrCode && <div className="space-y-2"><h4 className="text-sm font-semibold text-text">Sezonska karta</h4><div className="rounded-xl border border-[var(--border-subtle)] bg-surface/20 p-4"><p>{pass.season?.name ?? 'Sezona'}</p><QrCodeImage value={pass.qrCode} alt="QR sezonske karte" size={148} /></div></div>}
    {!error && <TicketOrderList onSessionExpired={onExpired} orders={orders} providers={getReadyPaymentProviders(config)} busy={busy} language={language} onPayOnline={(id, provider) => void pay(id, provider)} onCancelOrder={(id) => void action(id, 'cancel')} onRequestRefund={(id) => void action(id, 'refund')} />}
  </div>;
}
