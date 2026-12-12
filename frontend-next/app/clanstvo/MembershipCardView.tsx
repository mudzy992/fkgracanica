'use client';
import { useEffect, useState } from 'react';
import { Download, Printer } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { buildMembershipCardsHtml } from '@/lib/membership-card-document';
import { downloadHtml, openPrintHtml } from '@/lib/pass-print';
import { QrCodeImage } from '../../components/public/QrCodeImage';
import { membershipStatusLabel, type MembershipRow } from '../../lib/membership-public';
import { formatSarajevoDate } from '../../lib/public-date';
import { mediaUrl } from '../../lib/media-url';
import type { PublicLanguage } from '../../lib/public-language';

export function MembershipCardView({ membership, fallbackName, language }: { membership: MembershipRow; fallbackName?: string; language: PublicLanguage }) {
  const [enlarged, setEnlarged] = useState(false);
  const [settings, setSettings] = useState<Record<string, string>>({});
  useEffect(() => {
    const controller = new AbortController();
    fetch('/api/backend/settings/public', { cache: 'no-store', signal: controller.signal }).then((response) => { if (!response.ok) throw new Error('settings unavailable'); return response.json() as Promise<Record<string, string>>; }).then(setSettings).catch(() => { if (!controller.signal.aborted) console.warn('Public settings unavailable'); });
    return () => controller.abort();
  }, []);
  const card = membership.card;
  if (!card) return null;
  const name = [membership.user?.firstName, membership.user?.lastName].filter(Boolean).join(' ') || fallbackName || membership.user?.email || (language === 'en' ? 'Club member' : 'Član kluba');
  const club = settings['club.name'] ?? 'FK Gračanica';
  const crest = mediaUrl(settings['club.crestUrl'], 'thumb');
  const valid = membership.endDate ? formatSarajevoDate(membership.endDate) : '—';
  async function exportCard(print: boolean) {
    if (membership.status !== 'ACTIVE' || !card?.qrCode) return;
    const html = await buildMembershipCardsHtml([{ memberName: name, clubName: club, crestUrl: crest, cardNumber: card.cardNumber, status: membership.status, validUntil: valid, qrValue: card.qrCode }], `Članska kartica — ${name}`);
    if (print) openPrintHtml(html); else downloadHtml(`clanska-kartica-${card.cardNumber.replace(/[^a-zA-Z0-9_-]/g, '-')}.html`, html);
  }
  return <div className="space-y-4"><div className="flex flex-col items-start gap-6 lg:flex-row lg:items-start">
    <div className="relative mx-auto w-full max-w-[340px] overflow-hidden rounded-2xl border border-primary/25 shadow-lg" style={{ aspectRatio: '1.586 / 1' }}>
      <div className="absolute inset-0 bg-gradient-to-br from-primary/20 via-background to-surface" /><div className="absolute -right-8 -top-8 h-32 w-32 rounded-full bg-primary/10" /><div className="absolute -bottom-6 -left-6 h-24 w-24 rounded-full bg-primary/5" />
      <div className="relative flex h-full flex-col"><div className="flex items-center gap-2 border-b border-primary/15 bg-primary/10 px-4 py-2.5">{crest ? <img src={crest} alt="" className="h-8 w-8 object-contain" /> : <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/20 text-xs font-bold text-primary">FK</div>}<div className="min-w-0 flex-1"><p className="text-[10px] font-semibold uppercase tracking-wider text-primary">Članska kartica</p><p className="truncate text-sm font-bold text-text">{club}</p></div><span className="inline-flex shrink-0 items-center rounded-full bg-success/10 px-2.5 py-0.5 text-[10px] font-medium text-success">{membershipStatusLabel(membership.status)}</span></div>
        <div className="flex flex-1 items-end justify-between gap-3 px-4 py-3"><div className="min-w-0 flex-1"><p className="text-[10px] text-text-muted">Član</p><p className="truncate font-display text-lg font-bold leading-tight text-text">{name}</p><dl className="mt-2 space-y-0.5 text-[11px]"><div className="flex gap-1"><dt className="text-text-muted">Broj:</dt><dd className="font-mono font-medium text-text">{card.cardNumber}</dd></div><div className="flex gap-1"><dt className="text-text-muted">Važi do:</dt><dd className="font-medium text-text">{valid}</dd></div></dl></div>
        {membership.status === 'ACTIVE' && card.qrCode && <button type="button" onClick={() => setEnlarged((value) => !value)} className="shrink-0 rounded-lg border-2 border-primary/30 bg-white p-1 transition hover:border-primary" aria-label={enlarged ? 'Smanji QR članske kartice' : 'Povećaj QR članske kartice'}><QrCodeImage value={card.qrCode} alt="QR članske kartice" size={enlarged ? 180 : 64} /></button>}
        </div></div>
    </div><div className="flex flex-col gap-3 lg:pt-4">{membership.status === 'ACTIVE' && card.qrCode && <div className="flex flex-wrap gap-2"><Button type="button" size="sm" variant="outline" onClick={() => void exportCard(true)}><Printer className="mr-1.5 h-4 w-4" />Print</Button><Button type="button" size="sm" variant="outline" onClick={() => void exportCard(false)}><Download className="mr-1.5 h-4 w-4" />Preuzmi HTML</Button></div>}<p className="max-w-xs text-sm text-text-muted">Pokažite QR kod na ulazu. Klik na QR ga povećava. Print ili HTML za offline prikaz.</p></div>
  </div></div>;
}
