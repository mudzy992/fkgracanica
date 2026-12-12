import React from 'react';

/** This renderer never hands a QR to the image component for denied or invalid responses. */
export function TicketQrContent({ result, QrImage }) {
  const content = result?.kind === 'ready'
    ? React.createElement(QrImage, { value: result.qr, alt: 'QR ulaznice', size: 280, className: 'max-w-full h-auto' })
    : result
      ? React.createElement('p', { role: 'alert', className: 'text-sm text-text-muted' }, 'QR kod nije dostupan')
      : React.createElement('div', { 'aria-label': 'Učitavanje', className: 'h-64 w-64 max-w-full animate-pulse rounded-xl bg-[var(--border-subtle)]' });
  return React.createElement('div', { className: 'min-h-0 flex-1 overflow-y-auto px-4 py-3 flex flex-col items-center gap-3 pb-6' }, content,
    React.createElement('p', { className: 'text-center text-sm text-text-muted' }, 'Pokažite ovaj kod na ulazu ili blagajni'));
}
