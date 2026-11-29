export type MembershipStatus = 'PENDING' | 'ACTIVE' | 'SUSPENDED' | 'EXPIRED' | 'CANCELLED';
export type MembershipCard = { id?: string; cardNumber: string; qrCode: string; issuedAt?: string };
export type MembershipUser = { id:string; email:string; firstName?:string|null; lastName?:string|null };
export type MembershipRow = { id:string; status:MembershipStatus; startDate?:string|null; endDate?:string|null; createdAt?:string; updatedAt?:string; user?:MembershipUser; card?:MembershipCard|null };
export const MEMBERSHIP_FILTERS: {key:'all'|MembershipStatus;label:string}[]=[
  {key:'all',label:'Sve'},{key:'PENDING',label:'Na čekanju'},{key:'ACTIVE',label:'Aktivna'},
  {key:'SUSPENDED',label:'Suspendovana'},{key:'EXPIRED',label:'Istekla'},{key:'CANCELLED',label:'Otkazana'},
];
export function membershipName(user?:MembershipUser){return[user?.firstName,user?.lastName].filter(Boolean).join(' ').trim()||user?.email||'—';}
export function membershipStatusLabel(status:MembershipStatus){return({PENDING:'Na čekanju',ACTIVE:'Aktivno',SUSPENDED:'Suspendovano',EXPIRED:'Isteklo',CANCELLED:'Otkazano'} as const)[status]??status;}
export function canActivateMembership(status:MembershipStatus){return status==='PENDING'||status==='SUSPENDED'||status==='EXPIRED'||status==='CANCELLED';}
export function canRenewMembership(status:MembershipStatus){return status==='ACTIVE'||status==='EXPIRED';}
export function canSuspendMembership(status:MembershipStatus){return status==='ACTIVE';}
export function canCancelMembership(status:MembershipStatus){return status!=='CANCELLED';}
export function filterMemberships(rows:MembershipRow[],filter:'all'|MembershipStatus){return filter==='all'?rows:rows.filter(row=>row.status===filter);}
export function validMemberEmail(email:string){return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());}
