export type MembershipStatus = 'PENDING' | 'ACTIVE' | 'SUSPENDED' | 'EXPIRED' | 'CANCELLED' | string;

export interface MembershipCard {
  id: string;
  cardNumber: string;
  qrCode: string;
  issuedAt?: string | null;
}

export interface MembershipUser {
  id: string;
  email: string;
  firstName?: string | null;
  lastName?: string | null;
}

export interface MembershipRow {
  id: string;
  status: MembershipStatus;
  startDate?: string | null;
  endDate?: string | null;
  createdAt?: string | null;
  user?: MembershipUser | null;
  card?: MembershipCard | null;
}

export interface PublicTicketingConfig {
  modulesMembership?: boolean;
  modulesTicketing?: boolean;
  membershipAnnualPrice?: number;
  membershipOnlineEnabled?: boolean;
  onlineReady?: boolean;
  readyProviders?: string[];
  memberDiscountPercent?: number;
  stadiumCapacity?: number;
  maxBoxOfficeTicketsPerUser?: number;
  salesModes?: { boxOffice?: boolean; online?: boolean; onlineReady?: boolean };
  categories?: Array<{ id: string; label: string; price: number; isActive?: boolean }>;
  activeTicketMatch?: {
    id: string;
    scheduledAt: string;
    venue?: string | null;
    homeClub?: { id?: string; name: string; crestPath?: string | null } | null;
    awayClub?: { id?: string; name: string; crestPath?: string | null } | null;
  } | null;
  seasonPassAvailable?: boolean;
  seasonPassPrice?: number;
  seasonPassLabel?: string;
}

export function pickCurrentMembership(items: MembershipRow[]): MembershipRow | undefined {
  return (
    items.find((item) => item.status === 'ACTIVE') ??
    items.find((item) => item.status === 'PENDING') ??
    items[0]
  );
}

export function isMembershipConfirmActivated(data: unknown): boolean {
  return Boolean(data && typeof data === 'object' && (data as { status?: unknown }).status === 'ACTIVE');
}

export function membershipStatusLabel(status: MembershipStatus, language: 'bs' | 'en' = 'bs'): string {
  const labels = {
    bs: {
      ACTIVE: 'Aktivno članstvo',
      PENDING: 'Čeka uplatu / aktivaciju',
      SUSPENDED: 'Suspendovano',
      EXPIRED: 'Isteklo',
      CANCELLED: 'Otkazano',
    },
    en: {
      ACTIVE: 'Active membership',
      PENDING: 'Awaiting payment / activation',
      SUSPENDED: 'Suspended',
      EXPIRED: 'Expired',
      CANCELLED: 'Cancelled',
    },
  };
  return labels[language][status as keyof typeof labels.bs] ?? status;
}

export function validateMembershipJoinInput(
  input: { email: string; password: string },
  language: 'bs' | 'en' = 'bs',
): string | null {
  const email = input.email.trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return language === 'en' ? 'Enter a valid email address.' : 'Unesite ispravnu email adresu.';
  }
  if (input.password.length < 6) {
    return language === 'en'
      ? 'Password must be at least 6 characters long.'
      : 'Lozinka mora imati najmanje 6 znakova.';
  }
  return null;
}
