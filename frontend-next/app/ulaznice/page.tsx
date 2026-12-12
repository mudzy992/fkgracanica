import { staticPublicMetadata } from '@/lib/public-metadata';
import { TicketsLayout } from './TicketsLayout';

export const revalidate = 60;

export const metadata = staticPublicMetadata(
  { bs: 'FK Gračanica — Ulaznice', en: 'FK Gračanica — Tickets' },
  { bs: 'Kupovina ulaznica za utakmice FK Gračanica', en: 'Buy tickets for FK Gračanica matches' },
  { alternates: { canonical: '/ulaznice' } },
);

export default function UlaznicePage() {
  return <TicketsLayout />;
}
