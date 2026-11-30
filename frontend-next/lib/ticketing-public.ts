export type TicketPaymentIntent = 'box_office' | 'online';

export type TicketStatus =
  | 'RESERVED'
  | 'PAID_AT_BOX_OFFICE'
  | 'USED'
  | 'CANCELLED'
  | 'REFUND_REQUESTED'
  | string;

export type OrderStatus = 'pending' | 'paid' | 'cancelled' | 'refund_requested' | 'refunded' | string;

export type TicketOrderFilter = 'all' | 'active' | 'reserved' | 'closed';

export interface TicketMatchInfo {
  id: string;
  scheduledAt?: string;
  venue?: string | null;
  homeClub?: { id?: string; name: string } | null;
  awayClub?: { id?: string; name: string } | null;
}

export interface TicketRow {
  id: string;
  category: string;
  price: string | number;
  qrCode: string;
  status: TicketStatus;
  matchId?: string;
  match?: TicketMatchInfo | null;
}

export interface TicketOrderRow {
  id: string;
  status: OrderStatus;
  total: string | number;
  createdAt?: string;
  tickets?: TicketRow[];
  payment?: { status: string; method?: string } | null;
}

export interface MatchAvailability {
  matchId: string;
  capacity: number;
  sold: number;
  remaining: number;
  memberDiscountPercent: number;
  userTickets: number;
  maxPerUser: number | null;
  userRemainingQuota: number | null;
  onlineUnlimited?: boolean;
  salesModes?: { boxOffice: boolean; online: boolean };
}

export interface SeasonPassRow {
  id: string;
  status: 'PENDING' | 'ACTIVE' | 'CANCELLED' | string;
  qrCode?: string | null;
  price?: string | number | null;
  season?: { name?: string | null } | null;
}

const HIGH_ENTROPY_QR_RE = /^(?:ticket|member|season)_[0-9a-f]{32}$/;

/**
 * Verifies a QR code carries 128 bits of hexadecimal cryptographic randomness
 * (matching backend `generateQrCode` using `crypto.randomBytes(16)`).
 */
export function isHighEntropyTicketQrCode(qrCode: string | null | undefined): boolean {
  if (!qrCode || typeof qrCode !== 'string') return false;
  return HIGH_ENTROPY_QR_RE.test(qrCode);
}

/** Server looks up category price and member discount; client NEVER sends price/amount/currency. */
export function buildTicketReserveBody(input: {
  matchId: string;
  category: string;
  categoryId: string;
  quantity: number;
  paymentIntent: TicketPaymentIntent;
}) {
  const safeQty = Math.min(50, Math.max(1, Math.floor(Number.isFinite(input.quantity) ? input.quantity : 1)));
  return {
    matchId: input.matchId,
    category: input.category,
    categoryId: input.categoryId,
    quantity: safeQty,
    paymentIntent: input.paymentIntent,
  };
}

export function isTicketConfirmActivated(data: unknown): boolean {
  return Boolean(data && typeof data === 'object' && (data as { status?: unknown }).status === 'paid');
}

export function isSeasonPassConfirmActivated(data: unknown): boolean {
  return Boolean(data && typeof data === 'object' && (data as { status?: unknown }).status === 'ACTIVE');
}

/** Matches Vite & Prisma TicketStatus contract: only confirmed/paid tickets display a scannable QR. */
export function canShowTicketQr(status: string): boolean {
  return status === 'PAID_AT_BOX_OFFICE';
}

export function canPayOrderOnline(order: TicketOrderRow, onlineEnabled: boolean): boolean {
  if (!onlineEnabled || order.status !== 'pending') return false;
  if (order.payment?.status === 'CONFIRMED') return false;
  const tickets = order.tickets ?? [];
  if (tickets.length === 0) return false;
  return tickets.every((ticket) => ticket.status === 'RESERVED');
}

export function canCancelOrder(order: TicketOrderRow): boolean {
  return order.status === 'pending' && !(order.tickets ?? []).some((t) => canShowTicketQr(t.status));
}

export function canRequestRefund(order: TicketOrderRow): boolean {
  if (order.status !== 'paid') return false;
  if ((order.tickets ?? []).some((t) => t.status === 'USED')) return false;
  return true;
}

export function filterTicketOrders(orders: TicketOrderRow[], filter: TicketOrderFilter): TicketOrderRow[] {
  if (filter === 'all') return orders;
  if (filter === 'active') return orders.filter((o) => o.status === 'paid');
  if (filter === 'reserved') return orders.filter((o) => o.status === 'pending');
  return orders.filter((o) => ['cancelled', 'refunded', 'refund_requested'].includes(o.status));
}

export function formatTicketMatchLabel(match?: {
  homeClub?: { name?: string } | null;
  awayClub?: { name?: string } | null;
} | null): string {
  if (!match?.homeClub?.name || !match?.awayClub?.name) return '—';
  return `${match.homeClub.name} vs ${match.awayClub.name}`;
}

export function orderStatusLabel(status: string, language: 'bs' | 'en' = 'bs'): string {
  const map = {
    bs: {
      pending: 'Na čekanju',
      paid: 'Plaćeno',
      cancelled: 'Otkazano',
      refund_requested: 'Povrat zatražen',
      refunded: 'Povraćeno',
    },
    en: {
      pending: 'Pending',
      paid: 'Paid',
      cancelled: 'Cancelled',
      refund_requested: 'Refund requested',
      refunded: 'Refunded',
    },
  };
  return map[language][status as keyof typeof map.bs] ?? status;
}

export function ticketStatusLabel(status: string, language: 'bs' | 'en' = 'bs'): string {
  const map = {
    bs: {
      RESERVED: 'Rezervisano',
      PAID_AT_BOX_OFFICE: 'Plaćeno · QR aktivan',
      USED: 'Iskorišteno',
      CANCELLED: 'Otkazano',
      REFUND_REQUESTED: 'Povrat u obradi',
    },
    en: {
      RESERVED: 'Reserved',
      PAID_AT_BOX_OFFICE: 'Paid · QR active',
      USED: 'Used',
      CANCELLED: 'Cancelled',
      REFUND_REQUESTED: 'Refund pending',
    },
  };
  return map[language][status as keyof typeof map.bs] ?? status;
}
