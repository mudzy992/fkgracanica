import { staticPublicMetadata } from '@/lib/public-metadata';
import { MembershipLayout } from './MembershipLayout';

export const revalidate = 60;
export const metadata = staticPublicMetadata(
  { bs: 'FK Gračanica — Članstvo', en: 'FK Gračanica — Membership' },
  { bs: 'Učlani se u FK Gračanica', en: 'Join FK Gračanica' },
  { alternates: { canonical: '/clanstvo' } },
);
export default function ClanstvoPage() { return <MembershipLayout />; }
