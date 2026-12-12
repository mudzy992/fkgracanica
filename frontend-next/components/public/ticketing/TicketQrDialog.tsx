'use client';
import { useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { LargeTicketQr } from './LargeTicketQr';
import { loadOwnedTicketQr, type OwnedTicketQr } from '@/lib/ticket-qr-dialog.mjs';
import { TicketQrContent } from './TicketQrContent.mjs';
import { trapModalTab, useBodyScrollLock, useNativeModal } from './modal-effects';

/** Mounted only while open: closing aborts the request and discards QR and generated image state. */
export function TicketQrDialog({ orderId, ticketId, onClose, onExpired }: { orderId: string; ticketId: string; onClose: () => void; onExpired?: () => void }) {
  const [result, setResult] = useState<OwnedTicketQr | null>(null);
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  useBodyScrollLock(true);
  useNativeModal(ref, true);
  useEffect(() => {
    const controller = new AbortController();
    void loadOwnedTicketQr(orderId, ticketId, controller.signal).then((value) => {
      if (!controller.signal.aborted) setResult(value);
    }).catch(() => { if (!controller.signal.aborted) setResult({ kind: 'unavailable' }); });
    return () => controller.abort();
  }, [orderId, ticketId]);
  useEffect(() => { if (result?.kind === 'expired' && onExpired) onExpired(); }, [result, onExpired]);
  return createPortal(<dialog ref={ref} aria-modal="true" aria-labelledby={titleId} className="fixed inset-0 m-0 h-[100dvh] w-screen max-h-none max-w-none border-0 bg-transparent p-4 text-text backdrop:bg-transparent" onClick={(event) => { if (event.target === event.currentTarget) onClose(); }} onKeyDown={(event) => { if (event.key === 'Tab' || event.key === 'Escape') event.stopPropagation(); trapModalTab(event); }} onCancel={(event) => { event.preventDefault(); event.stopPropagation(); onClose(); }}>
    <div className="relative flex h-full items-center justify-center"><button type="button" tabIndex={-1} className="absolute inset-0 bg-black/40" aria-label="Zatvori" onClick={onClose} /><div className="relative z-10 flex w-full max-w-sm flex-col rounded-xl border border-[var(--border-subtle)] bg-background shadow-xl max-h-[min(92dvh,720px)]"><div className="flex shrink-0 items-center justify-between border-b border-[var(--border-subtle)] px-4 py-3"><div id={titleId} className="text-base font-semibold text-text">QR ulaznice</div><Button type="button" data-modal-initial-focus variant="ghost" size="icon" onClick={onClose} aria-label="Zatvori"><X aria-hidden className="h-4 w-4" /></Button></div>
    <TicketQrContent result={result} QrImage={LargeTicketQr} /></div></div>
  </dialog>, document.body);
}
