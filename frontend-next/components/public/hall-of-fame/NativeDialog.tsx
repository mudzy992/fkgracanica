'use client';
import { useEffect, useId, useRef, type ReactNode } from 'react';
import { X } from 'lucide-react';

export function Dialog({ open, onOpenChange, children, className }: { open: boolean; onOpenChange: (open: boolean) => void; children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDialogElement>(null);
  const label = useId();
  useEffect(() => {
    const element = ref.current;
    if (!element || !open) return;
    const previouslyFocused = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    element.showModal();
    element.querySelector<HTMLButtonElement>('button')?.focus();
    return () => { if (element.open) element.close(); document.body.style.overflow = overflow; previouslyFocused?.focus(); };
  }, [open]);
  if (!open) return null;
  return <dialog ref={ref} aria-labelledby={label} onCancel={event => { event.preventDefault(); onOpenChange(false); }} onMouseDown={event => { if (event.target === event.currentTarget) onOpenChange(false); }} className={`fixed inset-0 m-auto open:flex flex-col max-h-[min(92dvh,720px)] w-[calc(100%-2rem)] rounded-xl border bg-background p-0 text-text shadow-xl backdrop:bg-black/40 ${className ?? ''}`}><div id={label} className="sr-only">Legenda kluba</div>{children}</dialog>;
}
export function DialogHeader({ children, onClose }: { children: ReactNode; onClose: () => void }) { return <div className="flex shrink-0 items-center justify-between border-b border-[var(--border-subtle)] px-4 py-3"><div className="text-base font-semibold text-text">{children}</div><button type="button" aria-label="Zatvori" onClick={onClose} className="inline-flex h-9 w-9 items-center justify-center rounded-lg hover:bg-surface"><X aria-hidden className="h-4 w-4"/></button></div>; }
export function DialogBody({ children, className }: { children: ReactNode; className?: string }) { return <div className={`min-h-0 flex-1 overflow-y-auto px-4 py-3 ${className ?? ''}`}>{children}</div>; }
