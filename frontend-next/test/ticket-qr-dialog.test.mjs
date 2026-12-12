import test from 'node:test';
import assert from 'node:assert/strict';
import { loadOwnedTicketQr } from '../lib/ticket-qr-dialog.mjs';

test('foreign order or ticket never supplies QR to the dialog', async () => {
  for (const status of [403, 404]) {
    let parsed = false;
    const result = await loadOwnedTicketQr('foreign-order', 'foreign-ticket', undefined, async () => ({ ok: false, status, json: async () => { parsed = true; return { tickets: [{ id: 'foreign-ticket', status: 'PAID_AT_BOX_OFFICE', qrCode: 'secret' }] }; } }));
    assert.deepEqual(result, { kind: 'unavailable' });
    assert.equal(parsed, false);
  }
  const result = await loadOwnedTicketQr('my-order', 'foreign-ticket', undefined, async () => ({ ok: true, json: async () => ({ id: 'my-order', tickets: [{ id: 'my-ticket', status: 'PAID_AT_BOX_OFFICE', qrCode: 'secret' }] }) }));
  assert.deepEqual(result, { kind: 'unavailable' });
});

test('only the matching paid ticket in the owner order response supplies QR', async () => {
  let requested;
  const result = await loadOwnedTicketQr('order one', 'ticket-one', undefined, async (url, options) => { requested = [url, options]; return { ok: true, json: async () => ({ id: 'order one', tickets: [{ id: 'ticket-one', status: 'PAID_AT_BOX_OFFICE', qrCode: 'server-value' }] }) }; });
  assert.equal(requested[0], '/api/backend/ticketing/orders/order%20one');
  assert.equal(requested[1].cache, 'no-store');
  assert.deepEqual(result, { kind: 'ready', qr: 'server-value' });
  const reserved = await loadOwnedTicketQr('order', 'ticket', undefined, async () => ({ ok: true, json: async () => ({ id: 'order', tickets: [{ id: 'ticket', status: 'RESERVED', qrCode: 'secret' }] }) }));
  assert.deepEqual(reserved, { kind: 'unavailable' });
});

test('denied result renders unavailable and never renders a QR image', async () => {
  const React = await import('react');
  const { renderToStaticMarkup } = await import('react-dom/server');
  const { TicketQrContent } = await import('../components/public/ticketing/TicketQrContent.mjs');
  let renderedQr = false;
  const QrImage = () => { renderedQr = true; return React.createElement('img', { alt: 'QR' }); };
  const result = await loadOwnedTicketQr('other-order', 'other-ticket', undefined, async () => ({ ok: false, status: 404 }));
  const html = renderToStaticMarkup(React.createElement(TicketQrContent, { result, QrImage }));
  assert.match(html, /QR kod nije dostupan/);
  assert.doesNotMatch(html, /<img/);
  assert.equal(renderedQr, false);
});

test('dialog unmounts its ephemeral result and aborts in-flight responses', async () => {
  const { readFile } = await import('node:fs/promises');
  const dialog = await readFile(new URL('../components/public/ticketing/TicketQrDialog.tsx', import.meta.url), 'utf8');
  const list = await readFile(new URL('../app/ulaznice/TicketOrderList.tsx', import.meta.url), 'utf8');
  assert.match(list, /selectedTicket && <TicketQrDialog/);
  assert.match(list, /onClose=\{\(\) => setSelectedTicket\(null\)\}/);
  assert.match(dialog, /return \(\) => controller\.abort\(\)/);
  assert.match(dialog, /!controller\.signal\.aborted/);
  assert.doesNotMatch(dialog, /localStorage|sessionStorage|console\.|location|searchParams/);
  assert.doesNotMatch(list, /ticket\.qrCode/);
});
