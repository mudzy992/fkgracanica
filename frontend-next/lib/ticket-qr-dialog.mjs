/** Only the authenticated, owner-scoped order response can supply a ticket QR. */
export async function loadOwnedTicketQr(orderId, ticketId, signal, request = fetch) {
  const response = await request(`/api/backend/ticketing/orders/${encodeURIComponent(orderId)}`, {
    credentials: 'same-origin', cache: 'no-store', signal,
  });
  if (response.status === 401) return { kind: 'expired' };
  if (!response.ok) return { kind: 'unavailable' };
  const order = await response.json();
  if (!order || order.id !== orderId || !Array.isArray(order.tickets)) return { kind: 'unavailable' };
  const ticket = order.tickets.find((item) => item?.id === ticketId);
  if (ticket?.status !== 'PAID_AT_BOX_OFFICE' || typeof ticket.qrCode !== 'string' || !ticket.qrCode) return { kind: 'unavailable' };
  return { kind: 'ready', qr: ticket.qrCode };
}
