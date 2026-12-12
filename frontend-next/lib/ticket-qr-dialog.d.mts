export type OwnedTicketQr = { kind: 'ready'; qr: string } | { kind: 'expired' | 'unavailable' };
export function loadOwnedTicketQr(orderId: string, ticketId: string, signal?: AbortSignal): Promise<OwnedTicketQr>;
