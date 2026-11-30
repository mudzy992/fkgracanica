import type { Metadata } from 'next';
import { sanitizeNextPath } from '../../lib/security';
import { PrijavaClient } from './PrijavaClient';

export const metadata: Metadata = {
  title: 'Prijava — FK Gračanica',
  robots: { index: false, follow: false },
};

export default async function PrijavaPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string | string[] }>;
}) {
  const params = await searchParams;
  const rawNext = Array.isArray(params.next) ? params.next[0] : params.next;
  const safeNext = sanitizeNextPath(rawNext);
  return <PrijavaClient initialNext={safeNext} />;
}
